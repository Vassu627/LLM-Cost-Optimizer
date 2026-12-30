import { getModel, MODEL_CATALOG } from "./models";
import {
  requiredTierForLine,
  routingEasyShare,
  tierLabel,
  tierMeets,
} from "./tiers";
import type {
  LeverBreakdown,
  LineResult,
  ModelOption,
  ModelPricing,
  QualityTier,
  ReportResult,
  WorkloadLine,
} from "./types";

export const COMMITTED_DISCOUNT_RATE = 0.2;
const LEVER_ORDER = [
  "downgrade",
  "routing",
  "caching",
  "batch",
  "committed",
] as const;

export function monthlyInputCost(
  model: ModelPricing,
  line: WorkloadLine,
  trafficShare = 1,
): number {
  return (
    (line.requestsPerMonth *
      line.avgInputTokens *
      model.inputPerMillion *
      trafficShare) /
    1_000_000
  );
}

export function monthlyOutputCost(
  model: ModelPricing,
  line: WorkloadLine,
  trafficShare = 1,
): number {
  return (
    (line.requestsPerMonth *
      line.avgOutputTokens *
      model.outputPerMillion *
      trafficShare) /
    1_000_000
  );
}

export function monthlyListCost(
  model: ModelPricing,
  line: WorkloadLine,
  inputMult = 1,
  outputMult = 1,
): number {
  return (
    monthlyInputCost(model, line, inputMult) + monthlyOutputCost(model, line, outputMult)
  );
}

function cheapestModelForLine(
  line: WorkloadLine,
  minTier: QualityTier,
): ModelPricing {
  const eligible = MODEL_CATALOG.filter((m) => tierMeets(minTier, m.qualityTier));
  eligible.sort((a, b) => {
    const ca = monthlyListCost(a, line);
    const cb = monthlyListCost(b, line);
    return ca - cb;
  });
  return eligible[0] ?? getModel(line.modelId)!;
}

function smallModelForProvider(provider: ModelPricing["provider"]): ModelPricing {
  const small =
    MODEL_CATALOG.find((m) => m.provider === provider && m.tier === "small") ??
    MODEL_CATALOG.find((m) => m.tier === "small")!;
  return small;
}

/** Apply prompt-cache savings on the input portion of `baseMonthly` (after routing when applicable). */
export function applyCachingCost(
  model: ModelPricing,
  line: WorkloadLine,
  baseMonthly: number,
  inputCostAtBase: number,
): { cost: number; savings: number } {
  if (!model.supportsCaching || line.repeatedPrefixShare <= 0 || inputCostAtBase <= 0) {
    return { cost: baseMonthly, savings: 0 };
  }
  const prefixShare = Math.min(1, Math.max(0, line.repeatedPrefixShare));
  const listRate = model.inputPerMillion;
  const cacheRate = model.cacheReadPerMillion ?? listRate;
  if (listRate <= 0) {
    return { cost: baseMonthly, savings: 0 };
  }

  const outputCost = baseMonthly - inputCostAtBase;
  const prefixInputSpend = inputCostAtBase * prefixShare;
  const freshInputSpend = inputCostAtBase * (1 - prefixShare);
  const cachedPrefixSpend = prefixInputSpend * (cacheRate / listRate);
  const withCache = cachedPrefixSpend + freshInputSpend + Math.max(0, outputCost);
  const savings = Math.max(0, baseMonthly - withCache);
  return { cost: baseMonthly - savings, savings };
}

export function applyBatchCost(
  model: ModelPricing,
  line: WorkloadLine,
  baseMonthly: number,
): { cost: number; savings: number } {
  const batchShare = Math.min(1, Math.max(0, line.batchableShare));
  if (!model.supportsBatch || model.batchDiscount <= 0 || batchShare <= 0) {
    return { cost: baseMonthly, savings: 0 };
  }
  const batchPortion = baseMonthly * batchShare;
  const savings = batchPortion * model.batchDiscount;
  return { cost: baseMonthly - savings, savings };
}

function topThreeOptions(line: WorkloadLine, minTier: QualityTier): ModelOption[] {
  const eligible = MODEL_CATALOG.filter((m) => tierMeets(minTier, m.qualityTier));
  const ranked = eligible
    .map((m) => ({
      modelId: m.id,
      displayName: m.displayName,
      provider: m.provider,
      qualityTier: m.qualityTier,
      monthlyCost: monthlyListCost(m, line),
      tradeoff: "",
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  if (ranked[0]) {
    ranked[0].tradeoff = "Lowest list price that meets your quality bar for this task.";
  }
  if (ranked[1]) {
    ranked[1].tradeoff = `~${Math.round(((ranked[1].monthlyCost - ranked[0].monthlyCost) / ranked[0].monthlyCost) * 100)}% more for higher tier / provider diversity.`;
  }
  if (ranked[2]) {
    ranked[2].tradeoff = "Alternative if you need a specific provider or latency profile.";
  }
  return ranked;
}

export function analyzeLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  if (!current) {
    throw new Error(`Unknown model: ${line.modelId}`);
  }

  const minTier = requiredTierForLine(line.taskType, line.qualityRequirement);
  const currentMonthlyCost = monthlyListCost(current, line);

  const afterDowngradeModel = cheapestModelForLine(line, minTier);
  const afterDowngradeCost = monthlyListCost(afterDowngradeModel, line);
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  let postRoutingCost = afterDowngradeCost;
  let postRoutingInputCost = monthlyInputCost(afterDowngradeModel, line);
  let routingSavings = 0;
  const easyShare = routingEasyShare(line.taskType);
  if (easyShare > 0 && afterDowngradeModel.tier !== "small") {
    const routerSmall = smallModelForProvider(afterDowngradeModel.provider);
    const heavyCost = monthlyListCost(afterDowngradeModel, line) * (1 - easyShare);
    const easyCost = monthlyListCost(routerSmall, line) * easyShare;
    postRoutingCost = heavyCost + easyCost;
    postRoutingInputCost =
      monthlyInputCost(afterDowngradeModel, line, 1 - easyShare) +
      monthlyInputCost(routerSmall, line, easyShare);
    routingSavings = Math.max(0, afterDowngradeCost - postRoutingCost);
  }

  const cacheResult = applyCachingCost(
    afterDowngradeModel,
    line,
    postRoutingCost,
    postRoutingInputCost,
  );
  const postCacheCost = cacheResult.cost;
  const cachingSavings = cacheResult.savings;

  const batchResult = applyBatchCost(afterDowngradeModel, line, postCacheCost);
  const postBatchCost = batchResult.cost;
  const batchSavings = batchResult.savings;

  const preCommittedCost = postBatchCost;
  const committedSavings = preCommittedCost * COMMITTED_DISCOUNT_RATE;
  const optimisedMonthlyCost = preCommittedCost - committedSavings;

  const levers: LeverBreakdown = {
    downgrade: downgradeSavings,
    routing: routingSavings,
    caching: cachingSavings,
    batch: batchSavings,
    committed: committedSavings,
  };

  const monthlySavings = Math.max(0, currentMonthlyCost - optimisedMonthlyCost);

  const reasonParts: string[] = [];
  if (afterDowngradeModel.id !== current.id) {
    reasonParts.push(
      `Move to ${afterDowngradeModel.displayName} (${tierLabel(afterDowngradeModel.qualityTier)} tier).`,
    );
  }
  if (routingSavings > 0) {
    reasonParts.push(
      `Route ~${Math.round(easyShare * 100)}% of easy ${line.taskType} calls to a smaller model.`,
    );
  }
  if (cachingSavings > 0) {
    reasonParts.push(
      `Cache ~${Math.round(line.repeatedPrefixShare * 100)}% repeated input tokens.`,
    );
  }
  if (batchSavings > 0) {
    reasonParts.push(
      `Batch ${Math.round(line.batchableShare * 100)}% of traffic with 24h latency.`,
    );
  }

  return {
    lineId: line.id,
    label: `${line.taskType} on ${current.displayName}`,
    currentModelId: current.id,
    currentModelName: current.displayName,
    currentMonthlyCost,
    recommendedModelId: afterDowngradeModel.id,
    recommendedModelName: afterDowngradeModel.displayName,
    optimisedMonthlyCost,
    monthlySavings,
    reason: reasonParts.join(" ") || "Already on the cheapest tier that meets your bar.",
    levers,
    leverOrder: [...LEVER_ORDER],
    topOptions: topThreeOptions(line, minTier),
  };
}

export function analyzeWorkload(lines: WorkloadLine[]): ReportResult {
  const lineResults = lines.map(analyzeLine);
  const currentMonthlyTotal = lineResults.reduce((s, l) => s + l.currentMonthlyCost, 0);
  const optimisedMonthlyTotal = lineResults.reduce(
    (s, l) => s + l.optimisedMonthlyCost,
    0,
  );
  const monthlySavings = Math.max(0, currentMonthlyTotal - optimisedMonthlyTotal);
  const leverTotals: LeverBreakdown = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    committed: 0,
  };
  for (const lr of lineResults) {
    leverTotals.downgrade += lr.levers.downgrade;
    leverTotals.routing += lr.levers.routing;
    leverTotals.caching += lr.levers.caching;
    leverTotals.batch += lr.levers.batch;
    leverTotals.committed += lr.levers.committed;
  }

  return {
    lines: lineResults,
    currentMonthlyTotal,
    optimisedMonthlyTotal,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    leverTotals,
    isAlreadyEfficient: monthlySavings < 50,
    showMeterlineCta: monthlySavings >= 1000,
    committedDiscountRate: COMMITTED_DISCOUNT_RATE,
  };
}

/** Sum of lever deltas can exceed headline savings when levers stack; headline uses sequential application. */
export function sumLeverDeltas(levers: LeverBreakdown): number {
  return levers.downgrade + levers.routing + levers.caching + levers.batch + levers.committed;
}