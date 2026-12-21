# Architecture

## System diagram

```mermaid
flowchart LR
  subgraph client [Browser]
    UI[SpendScope UI]
    LS[(localStorage draft)]
  end
  subgraph next [Next.js on Vercel]
    INT[/api/intake]
    REP[/api/reports]
    LED[/api/leads]
    OG[/api/og/id]
    CE[cost-engine.ts]
    VAL[intake-schema Zod]
  end
  subgraph external [External]
    OAI[Gemini or OpenAI API]
    SB[(Supabase Postgres)]
    RS[Resend]
  end
  UI --> LS
  UI --> INT
  UI --> REP
  INT --> OAI
  INT --> VAL
  REP --> CE
  REP --> SB
  LED --> SB
  LED --> RS
  OG --> SB
```

## Data flow (plain English → report)

1. User pastes workload description → `POST /api/intake` with rate limit + length cap.
2. Gemini (preferred) or OpenAI returns JSON → `parseIntakeJson` (Zod) → workloads with `inferred` flags.
3. User edits structured lines (persisted in `localStorage`) → `POST /api/reports`.
4. `analyzeWorkload` computes per-line levers and totals → stored by id in Supabase or `.data/`.
5. Results view shows headline savings, lever chart, top-3 models, Meterline CTA if ≥ $1k/mo.
6. Optional email → `POST /api/leads` strips PII from public `/report/[id]` but emails link.
7. Share URL uses `generateMetadata` + `/api/og/[id]` for Twitter/OG preview.

## Stack choice

- **Next.js 16 + TypeScript + Tailwind** — Single repo for marketing page, calculator, APIs, and OG image generation.
- **Zod** — Single source of truth for LLM output validation.
- **Supabase** — Managed Postgres with minimal ops for reports/leads.
- **Recharts** — Accessible lever breakdown chart without heavy dashboard kits.
- **Vitest** — Fast unit tests for pure cost engine logic.

## Bounding LLM cost and latency

- Server-side only (`GEMINI_API_KEY` / `OPENAI_API_KEY` never in client).
- 2,000-character intake max; 30 req/hour/IP on intake and leads.
- In-process $5/day cap (`llm-budget.ts`); returns 503 with manual-form fallback when exceeded.
- `maxDuration = 30` on intake route; structured JSON (no tool loop).
- Default model `gemini-2.0-flash-lite` (Gemini) or `gpt-4o-mini` (OpenAI); ~$0.002 estimated per call.

## At 10,000 reports/day

- Move rate limits and LLM daily cap to Redis/Upstash; persist cap in Postgres.
- Precompute `MODEL_CATALOG` refresh via scheduled job when pricing JSON changes.
- Split read path: CDN-cache public `/report/[id]` HTML shell; edge-cache OG images in object storage.
- Queue lead emails; batch Resend sends.
- Add read replicas or D1/Neon connection pooling for report lookups.