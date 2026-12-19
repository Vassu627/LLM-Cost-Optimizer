import {
  intakeToWorkloadLines,
  parseIntakeJson,
} from "@/lib/intake-schema";
import {
  formatIntakeError,
  generateIntakeJson,
  resolveIntakeProvider,
} from "@/lib/intake-llm";
import {
  canSpendOnLlm,
  ESTIMATED_INTAKE_COST_USD,
  recordLlmSpend,
} from "@/lib/llm-budget";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export const maxDuration = 30;
const MAX_DESCRIPTION_CHARS = 2000;

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = rateLimit(ip);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again later or use the manual form." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec ?? 3600) } },
    );
  }

  let body: { description?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const description = body.description?.trim() ?? "";
  if (!description) {
    return NextResponse.json({ error: "Description is required." }, { status: 400 });
  }
  if (description.length > MAX_DESCRIPTION_CHARS) {
    return NextResponse.json(
      { error: `Description must be under ${MAX_DESCRIPTION_CHARS} characters.` },
      { status: 400 },
    );
  }

  if (!resolveIntakeProvider()) {
    return NextResponse.json(
      {
        error:
          "AI intake is not configured (set GEMINI_API_KEY or OPENAI_API_KEY). Use the manual workload form.",
        fallback: true,
      },
      { status: 503 },
    );
  }

  if (!canSpendOnLlm()) {
    return NextResponse.json(
      {
        error: "Daily AI budget reached ($5 cap). Use the manual form today.",
        fallback: true,
      },
      { status: 503 },
    );
  }

  try {
    const text = await generateIntakeJson(description);

    let parsedUnknown: unknown;
    try {
      const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      parsedUnknown = JSON.parse(trimmed);
    } catch {
      return NextResponse.json(
        { error: "AI returned invalid JSON.", fallback: true },
        { status: 502 },
      );
    }

    const validated = parseIntakeJson(parsedUnknown);
    if (!validated.ok) {
      return NextResponse.json(
        { error: `AI output failed validation: ${validated.error}`, fallback: true },
        { status: 502 },
      );
    }

    recordLlmSpend(ESTIMATED_INTAKE_COST_USD);
    const workloads = intakeToWorkloadLines(validated.data);

    return NextResponse.json({
      workloads,
      notes: validated.data.notes,
    });
  } catch (err) {
    console.error("intake error", err);
    return NextResponse.json(
      {
        error: formatIntakeError(err) || "AI intake failed. Use the manual form.",
        fallback: true,
      },
      { status: 502 },
    );
  }
}