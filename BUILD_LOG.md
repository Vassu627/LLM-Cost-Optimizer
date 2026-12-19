# Build log


**Note:** Dec 15–16 are pre-build research (no repo commits). Implementation commits are spread **2026-12-17 → 2026-12-21** per assignment git expectations.

## Research — 2026-12-15

**Hours worked:** 2  
**Shipped today:** No code — read the Meterline brief end-to-end; sketched user flow (plain English → review → results → email → share URL); listed all required root markdown files and MVP features.  
**Learned:** The only required LLM use is intake; all savings math must be deterministic and cite `PRICING_SOURCES.md` / `MODEL_TIERS.md`. Reviewers compare this log to `git log`, so commits need to land on distinct build days.  
**Stuck on:** Whether to use OpenAI vs free-tier providers for intake without a card — noted Gemini AI Studio and Groq as options.  
**Tomorrow:** Deep-dive provider pricing pages and benchmark sources for tier mapping.

## Research — 2026-12-16

**Hours worked:** 3  
**Shipped today:** No code — compared OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq list prices; drafted lever order (downgrade before caching to avoid double-count); watched how existing cost estimators present headline savings and share cards.  
**Learned:** Prompt caching and batch discounts vary by provider; agentic workloads need a higher minimum quality tier than classification. Chose Next.js App Router for API routes, OG images, and single Vercel deploy.  
**Stuck on:** How aggressive “routing” assumptions should be per task type — decided to encode explicit % in `tiers.ts` with short rationale in results copy.  
**Tomorrow:** Start repo scaffold and cost engine tests (Day 1 build).

## Day 1 — 2026-12-17

**Hours worked:** 4  
**Shipped today:** Next.js 16 + TypeScript + Tailwind scaffold; `MODEL_CATALOG` and `PRICING_SOURCES.md`; deterministic `cost-engine` with lever order (downgrade → routing → caching → batch → 20% committed); Vitest tests including double-count guard.  
**Learned:** Folder name with spaces broke `create-next-app` at repo root — scaffolded in `web/` then merged.  
**Stuck on:** npm install time on Windows; resolved by waiting for full install.  
**Tomorrow:** Calculator UI, workload form with `localStorage`, results view.

## Day 2 — 2026-12-18

**Hours worked:** 5  
**Shipped today:** Multi-line workload form + `localStorage` draft; SpendScope landing; results panel + lever chart; manual-path calculate flow; report API + local `.data/` storage; shareable `/report/[id]`; form field contrast fix for Windows dark mode.  
**Learned:** Results must apply levers sequentially so headline savings does not double-count; `$328/mo` on GPT-4.1 (40k × 2.5k/400 tokens) matches list-price math.  
**Stuck on:** Groq/Gemini intake debugging (moved to Day 3 commits).  
**Tomorrow:** LLM intake (Groq `openai/gpt-oss-20b`), Zod normalization, leads + Resend, Supabase schema.

## Day 3 — 2026-12-19

**Hours worked:** 4  
**Shipped today:** `POST /api/intake` with Gemini + Groq providers (`intake-llm.ts`), Zod validation, `normalizeIntakeJsonRoot` for bare JSON arrays, and “AI inferred” badges; `POST /api/leads` with Resend email + Supabase/local storage; `supabase/schema.sql`; `PROMPTS.md` with provider notes; IP rate limits and $5/day LLM budget guard. Committed intake + leads on this day’s git history.  
**Learned:** Groq’s deprecated `llama-3.1-8b-instant` 404s on free tier — default intake model is now `openai/gpt-oss-20b`. Gemini returned 403 in my region without billing; provider fallback chain (Gemini → Groq → OpenAI) keeps the manual form as the real fallback.  
**Stuck on:** Resend and Supabase only work once env vars are set — local dev still fine via `.data/` and skipping email when `RESEND_API_KEY` is missing.  
**Tomorrow:** `/api/og/[id]` share cards, GitHub Actions CI green on `main`, finalize `ARCHITECTURE.md` and abuse-limit notes in README.

## Day 4 — 2026-12-20

**Hours worked:** _fill_  
**Shipped today:** _fill (planned: Vercel deploy, env vars, Lighthouse fixes, 3 customer conversations)_  
**Learned:** _fill_  
**Stuck on:** _fill_  
**Tomorrow:** GTM / UNIT_ECONOMICS / RETRO polish, demo video, screenshots.

## Day 5 — 2026-12-21

**Hours worked:** _fill_  
**Shipped today:** _fill (planned: README live URL + screenshots, BUILD_LOG/RETRO complete, Google Form submit)_  
**Learned:** _fill_  
**Stuck on:** _fill_  
**Tomorrow:** Submit before 11:59 PM IST.