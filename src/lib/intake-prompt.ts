import { MODEL_CATALOG, PROVIDER_LABELS } from "./models";
import { TASK_TYPES, QUALITY_REQUIREMENTS } from "./types";

const modelList = MODEL_CATALOG.map(
  (m) => `${m.id} (${PROVIDER_LABELS[m.provider]}, ${m.tier})`,
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You convert plain-English descriptions of LLM workloads into structured JSON for a cost calculator.

Rules:
- Output ONLY valid JSON matching the schema (no markdown, no code fences).
- Root value MUST be a JSON object with a "workloads" array — never a bare array at the top level.
- Example root: {"workloads":[{"provider":"openai","modelId":"gpt-4.1","requestsPerMonth":40000,"avgInputTokens":2500,"avgOutputTokens":400,"taskType":"chat","qualityRequirement":"good_enough","repeatedPrefixShare":0.4,"batchableShare":0.05,"inferredFields":["avgInputTokens"]}],"notes":"optional"}
- Split distinct workloads into separate array items (e.g. chat bot vs nightly batch).
- Estimate tokens realistically: short classification ~500 in / 50 out; chat ~2k in / 400 out; summarisation ~8k in / 500 out unless specified.
- repeatedPrefixShare: 0–1 share of input tokens that repeat every request (system prompts, RAG context). Default 0.35 for chat/RAG, 0.1 for classification, 0 for one-off jobs.
- batchableShare: 0–1 share of requests that can wait 24h. Default 0.9 for offline tagging/summarisation, 0.05 for interactive chat.
- qualityRequirement: frontier | good_enough | cheapest — infer from language ("must stay GPT-4 class" → frontier).
- taskType: one of ${TASK_TYPES.join(", ")}.
- provider/modelId: pick the closest match from the catalog; omit modelId only if truly unknown (we will default to provider flagship).
- List every field you guessed in inferredFields (use exact keys: provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixShare, batchableShare).

Model catalog IDs:
${modelList}

qualityRequirement options: ${QUALITY_REQUIREMENTS.join(", ")}.`;