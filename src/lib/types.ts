export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  "frontier",
  "good_enough",
  "cheapest",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type QualityTier = "frontier" | "strong" | "capable" | "economy";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  displayName: string;
  tier: "flagship" | "mid" | "small";
  qualityTier: QualityTier;
  inputPerMillion: number;
  outputPerMillion: number;
  cacheWritePerMillion?: number;
  cacheReadPerMillion?: number;
  batchDiscount: number;
  supportsCaching: boolean;
  supportsBatch: boolean;
}

export interface WorkloadLine {
  id: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number;
  batchableShare: number;
  /** Fields inferred by LLM intake */
  inferred?: Partial<
    Record<
      | "provider"
      | "modelId"
      | "requestsPerMonth"
      | "avgInputTokens"
      | "avgOutputTokens"
      | "taskType"
      | "qualityRequirement"
      | "repeatedPrefixShare"
      | "batchableShare",
      boolean
    >
  >;
}

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

export interface ModelOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  qualityTier: QualityTier;
  monthlyCost: number;
  tradeoff: string;
}

export interface LineResult {
  lineId: string;
  label: string;
  currentModelId: string;
  currentModelName: string;
  currentMonthlyCost: number;
  recommendedModelId: string;
  recommendedModelName: string;
  optimisedMonthlyCost: number;
  monthlySavings: number;
  reason: string;
  levers: LeverBreakdown;
  leverOrder: string[];
  topOptions: ModelOption[];
}

export interface ReportResult {
  lines: LineResult[];
  currentMonthlyTotal: number;
  optimisedMonthlyTotal: number;
  monthlySavings: number;
  annualSavings: number;
  leverTotals: LeverBreakdown;
  isAlreadyEfficient: boolean;
  showMeterlineCta: boolean;
  committedDiscountRate: number;
}

export interface StoredReport {
  id: string;
  createdAt: string;
  workloads: WorkloadLine[];
  result: ReportResult;
  email?: string;
  company?: string;
  role?: string;
  spendBand?: string;
}