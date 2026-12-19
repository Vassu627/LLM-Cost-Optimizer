# LLM prompts (intake only)

Full system prompt lives in `src/lib/intake-prompt.ts` (`INTAKE_SYSTEM_PROMPT`).

## Output schema

Validated in code with `intakeResponseSchema` / `INTAKE_JSON_SCHEMA` in `src/lib/intake-schema.ts`. Top-level shape:

```json
{
  "workloads": [
    {
      "provider": "openai",
      "modelId": "gpt-4.1",
      "requestsPerMonth": 40000,
      "avgInputTokens": 2500,
      "avgOutputTokens": 350,
      "taskType": "chat",
      "qualityRequirement": "good_enough",
      "repeatedPrefixShare": 0.4,
      "batchableShare": 0.05,
      "inferredFields": ["avgInputTokens", "repeatedPrefixShare"]
    }
  ],
  "notes": "optional"
}
```

## Provider

- **Default:** Google AI Studio — `gemini-2.0-flash-lite` with `responseMimeType: application/json` (`src/lib/intake-llm.ts`).
- **Optional:** OpenAI `gpt-4o-mini` with `response_format: json_object` if only `OPENAI_API_KEY` is set.

## Why this design

- **Strict JSON output** — one shot, easy to validate with Zod.
- **Catalog inlined in prompt** — reduces hallucinated model IDs; unknown IDs still fail Zod + `getModel` check.
- **`inferredFields` array** — drives UI “AI inferred” badges without guessing from diff.
- **Temperature 0.2** — stable numbers for tokens/requests.

## What did not work (early attempts)

- Asking the model to emit monthly **costs** — duplicated deterministic engine and drifted from list prices.
- Free-form markdown tables — fragile to parse; replaced with strict JSON + Zod.
- Letting the model pick lever order — removed; levers are code-only.