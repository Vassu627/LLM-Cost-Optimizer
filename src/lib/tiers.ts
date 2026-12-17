import type { QualityRequirement, QualityTier, TaskType } from "./types";

/**
 * Minimum quality tier allowed per task + user requirement.
 * Tier ordering: frontier > strong > capable > economy
 */
const TIER_RANK: Record<QualityTier, number> = {
  frontier: 4,
  strong: 3,
  capable: 2,
  economy: 1,
};

const TASK_MIN_TIER: Record<TaskType, QualityTier> = {
  chat: "capable",
  classification: "economy",
  summarisation: "capable",
  code: "strong",
  rag: "strong",
  agentic: "frontier",
};

const REQUIREMENT_CEILING: Record<QualityRequirement, QualityTier> = {
  frontier: "frontier",
  good_enough: "strong",
  cheapest: "economy",
};

export function tierMeets(minRequired: QualityTier, modelTier: QualityTier): boolean {
  return TIER_RANK[modelTier] >= TIER_RANK[minRequired];
}

export function requiredTierForLine(
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): QualityTier {
  const taskMin = TASK_MIN_TIER[taskType];
  const reqCeiling = REQUIREMENT_CEILING[qualityRequirement];
  return TIER_RANK[taskMin] > TIER_RANK[reqCeiling] ? taskMin : reqCeiling;
}

export function routingEasyShare(taskType: TaskType): number {
  switch (taskType) {
    case "classification":
      return 0.65;
    case "summarisation":
      return 0.45;
    case "chat":
      return 0.3;
    case "rag":
      return 0.25;
    case "code":
      return 0.15;
    case "agentic":
      return 0.1;
    default:
      return 0.3;
  }
}

export function tierLabel(tier: QualityTier): string {
  const labels: Record<QualityTier, string> = {
    frontier: "Frontier",
    strong: "Strong",
    capable: "Capable",
    economy: "Economy",
  };
  return labels[tier];
}