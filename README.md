# SpendScope — LLM Cost Optimizer

SpendScope is a free web calculator for engineers and founders who pay for LLM APIs. It turns workload details into deterministic savings from model switches, prompt caching, batch pricing, smart routing, and Meterline-style committed capacity.

**Live demo:** _Deploy to Vercel and add URL here._

## Screenshots

**Demo video:**

## Quick start

```bash
npm install
cp .env.example .env.local   # add keys as needed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Command                              | Purpose                              |
| ------------------------------------ | ------------------------------------ |
| `npm run dev`                        | Local app                            |
| `npm run build` / `npm start`        | Production                           |
| `npm test`                           | Vitest (cost engine + intake schema) |
| `npm run lint` / `npm run typecheck` | CI checks                            |

### Environment variables

See `.env.example`. Minimum for full MVP:

- `GEMINI_API_KEY` — AI intake via [Google AI Studio](https://aistudio.google.com/apikey) (free tier; no card often required). Manual form works without any LLM key.
- `OPENAI_API_KEY` — optional alternative intake provider
- `NEXT_PUBLIC_APP_URL` — canonical URL for emails and OG tags
- `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` — report storage (falls back to `.data/` locally)
- `RESEND_API_KEY` — transactional email when saving a report

### Deploy.

## Decisions

1. **Next.js App Router** — API routes for LLM intake, OG images, and reports in one deploy; strong TypeScript and Vercel fit.
2. **Deterministic cost engine** — All dollar math in `src/lib/cost-engine.ts`; LLM only parses plain English.
3. **Lever order** — Downgrade → routing → caching → batch → 20% committed; each step uses the post-step cost so caching isn’t applied to replaced models.
4. **Local `.data` fallback** — Lets reviewers run reports without Supabase; production should use Postgres/Supabase.
5. **Gemini Flash-Lite for intake (default)** — Structured JSON + Zod validation; OpenAI optional; $5/day spend cap in `src/lib/llm-budget.ts`.
