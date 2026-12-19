import { describe, expect, it } from "vitest";
import {
  intakeToWorkloadLines,
  normalizeIntakeJsonRoot,
  parseIntakeJson,
} from "./intake-schema";

describe("intake schema", () => {
  it("accepts valid payload", () => {
    const result = parseIntakeJson({
      workloads: [
        {
          provider: "openai",
          modelId: "gpt-4.1",
          requestsPerMonth: 40000,
          avgInputTokens: 2500,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.4,
          batchableShare: 0.05,
        },
      ],
    });
    expect(result.ok).toBe(true);
  });

  it("accepts bare array from LLM by normalizing to workloads wrapper", () => {
    const result = parseIntakeJson([
      {
        provider: "openai",
        modelId: "gpt-4.1",
        requestsPerMonth: 1000,
        avgInputTokens: 500,
        avgOutputTokens: 50,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.2,
        batchableShare: 0,
      },
    ]);
    expect(result.ok).toBe(true);
    expect(normalizeIntakeJsonRoot([{ provider: "x" }])).toEqual({
      workloads: [{ provider: "x" }],
    });
  });

  it("rejects invalid task type", () => {
    const result = parseIntakeJson({
      workloads: [
        {
          provider: "openai",
          requestsPerMonth: 100,
          avgInputTokens: 100,
          avgOutputTokens: 10,
          taskType: "unknown",
          qualityRequirement: "cheapest",
          repeatedPrefixShare: 0,
          batchableShare: 0,
        },
      ],
    });
    expect(result.ok).toBe(false);
  });

  it("maps intake rows to workload lines with inferred flags", () => {
    const parsed = parseIntakeJson({
      workloads: [
        {
          provider: "anthropic",
          requestsPerMonth: 5000,
          avgInputTokens: 800,
          avgOutputTokens: 100,
          taskType: "summarisation",
          qualityRequirement: "cheapest",
          repeatedPrefixShare: 0.2,
          batchableShare: 0.8,
          inferredFields: ["requestsPerMonth", "avgInputTokens"],
        },
      ],
    });
    if (!parsed.ok) throw new Error("expected ok");
    const lines = intakeToWorkloadLines(parsed.data);
    expect(lines[0].inferred?.requestsPerMonth).toBe(true);
    expect(lines[0].modelId).toBeTruthy();
  });
});