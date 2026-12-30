import { describe, expect, it } from "vitest";
import {
  analyzeLine,
  analyzeWorkload,
  applyBatchCost,
  applyCachingCost,
  monthlyInputCost,
  monthlyListCost,
  sumLeverDeltas,
} from "./cost-engine";
import { getModel } from "./models";
import type { WorkloadLine } from "./types";

const baseLine = (): WorkloadLine => ({
  id: "test",
  provider: "anthropic",
  modelId: "claude-opus-4",
  requestsPerMonth: 10_000,
  avgInputTokens: 2000,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.5,
  batchableShare: 0.1,
});

describe("cost engine", () => {
  it("recommends cheaper model when quality allows downgrade", () => {
    const result = analyzeLine(baseLine());
    expect(result.currentMonthlyCost).toBeGreaterThan(result.optimisedMonthlyCost);
    expect(result.recommendedModelId).not.toBe("claude-opus-4");
  });

  it("returns zero headline savings when already on smallest tier", () => {
    const line = { ...baseLine(), modelId: "gpt-4.1-nano", provider: "openai" as const };
    line.qualityRequirement = "cheapest";
    line.taskType = "classification";
    const r = analyzeLine(line);
    expect(r.monthlySavings).toBeLessThan(50);
  });

  it("applies caching only on post-downgrade cost", () => {
    const withCache = analyzeLine({ ...baseLine(), repeatedPrefixShare: 0.8 });
    const noCache = analyzeLine({ ...baseLine(), repeatedPrefixShare: 0 });
    expect(withCache.levers.caching).toBeGreaterThan(0);
    expect(noCache.levers.caching).toBe(0);
    expect(withCache.monthlySavings).toBeGreaterThan(noCache.monthlySavings);
  });

  it("batch savings require batchable share on batch-capable models", () => {
    const model = getModel("gpt-4.1-nano")!;
    const line = { ...baseLine(), batchableShare: 0.9 };
    const base = monthlyListCost(model, line);
    const withBatch = applyBatchCost(model, line, base);
    const withoutBatch = applyBatchCost(model, { ...line, batchableShare: 0 }, base);
    expect(withBatch.savings).toBeGreaterThan(0);
    expect(withoutBatch.savings).toBe(0);
  });

  it("headline savings do not exceed sum of naive lever deltas (no double count)", () => {
    const line = baseLine();
    const result = analyzeLine(line);
    const naive = sumLeverDeltas(result.levers);
    expect(result.monthlySavings).toBeLessThanOrEqual(naive + 0.01);
    expect(result.currentMonthlyCost - result.optimisedMonthlyCost).toBeCloseTo(
      result.monthlySavings,
      2,
    );
  });

  it("never reports negative caching savings when routing reduces cost first", () => {
    const line: WorkloadLine = {
      id: "classify",
      provider: "openai",
      modelId: "gpt-4.1",
      requestsPerMonth: 100_000,
      avgInputTokens: 10_000,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.05,
      batchableShare: 0,
    };
    const result = analyzeLine(line);
    expect(result.levers.routing).toBeGreaterThan(0);
    expect(result.levers.caching).toBeGreaterThanOrEqual(0);
  });

  it("applyCachingCost uses routed input cost so cache never increases spend", () => {
    const line: WorkloadLine = {
      id: "x",
      provider: "openai",
      modelId: "gpt-4.1",
      requestsPerMonth: 100_000,
      avgInputTokens: 10_000,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.05,
      batchableShare: 0,
    };
    const model = getModel("gpt-4.1")!;
    const small = getModel("gpt-4.1-nano")!;
    const easyShare = 0.65;
    const routedCost =
      monthlyListCost(model, line) * (1 - easyShare) +
      monthlyListCost(small, line) * easyShare;
    const routedInput =
      monthlyInputCost(model, line, 1 - easyShare) +
      monthlyInputCost(small, line, easyShare);
    const { savings } = applyCachingCost(model, line, routedCost, routedInput);
    expect(savings).toBeGreaterThanOrEqual(0);
  });

  it("aggregates multiple workload lines", () => {
    const report = analyzeWorkload([
      baseLine(),
      { ...baseLine(), id: "b", taskType: "classification", modelId: "gpt-4.1" },
    ]);
    expect(report.lines).toHaveLength(2);
    expect(report.currentMonthlyTotal).toBeGreaterThan(report.optimisedMonthlyTotal);
  });
});