import { INTAKE_SYSTEM_PROMPT } from "@/lib/intake-prompt";
import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";

export type IntakeProvider = "gemini" | "groq" | "openai";

const USER_PREFIX = "Describe workloads JSON for:\n\n";

function providerOrder(): IntakeProvider[] {
  const pref = process.env.INTAKE_PROVIDER?.trim().toLowerCase();
  if (pref === "groq") return ["groq", "gemini", "openai"];
  if (pref === "openai") return ["openai", "groq", "gemini"];
  if (pref === "gemini") return ["gemini", "groq", "openai"];
  return ["gemini", "groq", "openai"];
}

function hasKey(provider: IntakeProvider): boolean {
  switch (provider) {
    case "gemini":
      return Boolean(process.env.GEMINI_API_KEY?.trim());
    case "groq":
      return Boolean(process.env.GROQ_API_KEY?.trim());
    case "openai":
      return Boolean(process.env.OPENAI_API_KEY?.trim());
  }
}

export function resolveIntakeProvider(): IntakeProvider | null {
  for (const p of providerOrder()) {
    if (hasKey(p)) return p;
  }
  return null;
}

async function intakeWithGemini(description: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY!;
  const modelName = process.env.GEMINI_INTAKE_MODEL ?? "gemini-2.0-flash-lite";
  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: INTAKE_SYSTEM_PROMPT,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });
  const result = await model.generateContent(USER_PREFIX + description);
  const text = result.response.text();
  if (!text?.trim()) throw new Error("Empty model response");
  return text;
}

async function intakeWithOpenAICompat(
  description: string,
  apiKey: string,
  baseURL: string | undefined,
  model: string,
): Promise<string> {
  const client = new OpenAI({ apiKey, baseURL });
  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: INTAKE_SYSTEM_PROMPT },
      { role: "user", content: USER_PREFIX + description },
    ],
  });
  const text = completion.choices[0]?.message?.content;
  if (!text) throw new Error("Empty model response");
  return text;
}

/** Groq retired `llama-3.1-8b-instant` for dev/free — use openai/gpt-oss-20b (see Groq deprecations). */
const DEFAULT_GROQ_INTAKE_MODEL = "openai/gpt-oss-20b";

async function intakeWithGroq(description: string): Promise<string> {
  const model =
    process.env.GROQ_INTAKE_MODEL?.trim() || DEFAULT_GROQ_INTAKE_MODEL;
  const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY!,
    baseURL: "https://api.groq.com/openai/v1",
  });
  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    max_tokens: 4096,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: INTAKE_SYSTEM_PROMPT },
      { role: "user", content: USER_PREFIX + description },
    ],
  });
  const text = completion.choices[0]?.message?.content;
  if (!text) throw new Error("Empty model response");
  return text;
}

async function intakeWithOpenAI(description: string): Promise<string> {
  return intakeWithOpenAICompat(
    description,
    process.env.OPENAI_API_KEY!,
    undefined,
    process.env.INTAKE_MODEL ?? "gpt-4o-mini",
  );
}

async function runProvider(provider: IntakeProvider, description: string): Promise<string> {
  switch (provider) {
    case "gemini":
      return intakeWithGemini(description);
    case "groq":
      return intakeWithGroq(description);
    case "openai":
      return intakeWithOpenAI(description);
  }
}

export async function generateIntakeJson(description: string): Promise<string> {
  const failures: string[] = [];

  for (const provider of providerOrder()) {
    if (!hasKey(provider)) continue;
    try {
      return await runProvider(provider, description);
    } catch (err) {
      const msg = formatIntakeError(err);
      failures.push(`${provider}: ${msg}`);
      console.warn(`intake provider ${provider} failed:`, msg);
    }
  }

  throw new Error(
    failures.length
      ? failures.join(" | ")
      : "No LLM provider configured",
  );
}

export function formatIntakeError(err: unknown): string {
  if (err instanceof Error) {
    const m = err.message;
    if (m.includes("free tier is not available") || m.includes("[403 Forbidden]")) {
      return (
        "Gemini free tier is not available for your Google Cloud project/region. " +
        "Create a new API key in Google AI Studio, set INTAKE_PROVIDER=groq with a free Groq key " +
        "(console.groq.com), or use the manual form."
      );
    }
    if (m.includes("does not exist or you do not have access")) {
      return (
        "Groq model not available. Set GROQ_INTAKE_MODEL=openai/gpt-oss-20b in .env " +
        "(llama-3.1-8b-instant was retired on Groq free tier)."
      );
    }
    if (m.includes("API key not valid") || m.includes("INVALID_ARGUMENT")) {
      return "Invalid API key for the configured provider.";
    }
    return m.length > 280 ? `${m.slice(0, 280)}…` : m;
  }
  return "Unknown intake error";
}