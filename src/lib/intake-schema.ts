import { z } from "zod";
import {
  PROVIDER_LABELS,
  defaultModelForProvider,
  getModel,
} from "./models";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type ProviderId, type WorkloadLine } from "./types";
import { nanoid } from "nanoid";

const providerEnum = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export const intakeLineSchema = z.object({
  label: z.string().optional(),
  provider: providerEnum,
  modelId: z.string().optional(),
  requestsPerMonth: z.number().int().positive().max(100_000_000),
  avgInputTokens: z.number().int().positive().max(2_000_000),
  avgOutputTokens: z.number().int().nonnegative().max(2_000_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).optional(),
});

export const intakeResponseSchema = z.object({
  workloads: z.array(intakeLineSchema).min(1).max(20),
  notes: z.string().optional(),
});

export type IntakeResponse = z.infer<typeof intakeResponseSchema>;

const INFERRED_KEYS = new Set([
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchableShare",
]);

export function intakeToWorkloadLines(data: IntakeResponse): WorkloadLine[] {
  return data.workloads.map((row) => {
    const provider = row.provider as ProviderId;
    let modelId = row.modelId;
    if (!modelId || !getModel(modelId)) {
      modelId = defaultModelForProvider(provider);
    }
    const inferred = row.inferredFields?.reduce<WorkloadLine["inferred"]>((acc, key) => {
      if (INFERRED_KEYS.has(key)) {
        acc = acc ?? {};
        acc[key as keyof NonNullable<WorkloadLine["inferred"]>] = true;
      }
      return acc;
    }, undefined);

    return {
      id: nanoid(10),
      provider,
      modelId,
      requestsPerMonth: row.requestsPerMonth,
      avgInputTokens: row.avgInputTokens,
      avgOutputTokens: row.avgOutputTokens,
      taskType: row.taskType,
      qualityRequirement: row.qualityRequirement,
      repeatedPrefixShare: row.repeatedPrefixShare,
      batchableShare: row.batchableShare,
      inferred,
    };
  });
}

function isWorkloadLineLike(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const o = value as Record<string, unknown>;
  return "provider" in o && "requestsPerMonth" in o;
}

/** Groq/OpenAI models sometimes return a bare array or a single line object. */
export function normalizeIntakeJsonRoot(raw: unknown): unknown {
  if (Array.isArray(raw)) {
    return { workloads: raw };
  }
  if (!raw || typeof raw !== "object") return raw;

  const o = raw as Record<string, unknown>;
  if (Array.isArray(o.workloads)) return raw;
  if (Array.isArray(o.workload)) return { workloads: o.workload, notes: o.notes };
  if (isWorkloadLineLike(raw)) return { workloads: [raw] };

  const data = o.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const nested = data as Record<string, unknown>;
    if (Array.isArray(nested.workloads)) return nested;
  }

  return raw;
}

export function parseIntakeJson(raw: unknown): {
  ok: true;
  data: IntakeResponse;
} | {
  ok: false;
  error: string;
} {
  const parsed = intakeResponseSchema.safeParse(normalizeIntakeJsonRoot(raw));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.message };
  }
  for (const w of parsed.data.workloads) {
    if (w.modelId && !getModel(w.modelId)) {
      return { ok: false, error: `Unknown modelId: ${w.modelId}` };
    }
    if (!PROVIDER_LABELS[w.provider as ProviderId]) {
      return { ok: false, error: `Unknown provider: ${w.provider}` };
    }
  }
  return { ok: true, data: parsed.data };
}

export const INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["workloads"],
  properties: {
    workloads: {
      type: "array",
      minItems: 1,
      maxItems: 20,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "provider",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchableShare",
        ],
        properties: {
          label: { type: "string" },
          provider: { type: "string", enum: providerEnum.options },
          modelId: { type: "string" },
          requestsPerMonth: { type: "integer", minimum: 1 },
          avgInputTokens: { type: "integer", minimum: 1 },
          avgOutputTokens: { type: "integer", minimum: 0 },
          taskType: { type: "string", enum: [...TASK_TYPES] },
          qualityRequirement: { type: "string", enum: [...QUALITY_REQUIREMENTS] },
          repeatedPrefixShare: { type: "number", minimum: 0, maximum: 1 },
          batchableShare: { type: "number", minimum: 0, maximum: 1 },
          inferredFields: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
    notes: { type: "string" },
  },
} as const;