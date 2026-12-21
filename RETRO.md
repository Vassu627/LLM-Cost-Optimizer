# Retrospective

## 1. Hardest bug

The batch-savings test kept failing because the cost engine correctly recommended DeepSeek or Groq models that do not support batch APIs, so `levers.batch` stayed at zero even with 90% batchable traffic. I first suspected a math bug in `applyBatchCost`, then logged intermediate models and saw the recommended SKU changing per task tier. Fixing it meant separating “engine applies batch only when the **recommended** model supports it” from unit-testing `applyBatchCost` directly on GPT-4.1 nano. That matched product reality and made the test stable.

## 2. Reversed decision

I initially enabled Next.js `cacheComponents` from the default template. Report pages and OG routes then failed prerendering when reading filesystem/Supabase-backed reports. I reversed course and removed `cacheComponents` instead of wrapping every dynamic read in Suspense/`use cache`, trading some static optimization for a simpler MVP that builds cleanly on Vercel.

## 3. Intake prompt evolution

Early prompt allowed the model to output `monthlyCost` fields. A description like “40k chats on GPT-4o” produced plausible dollars that disagreed with list prices in our catalog. I removed all cost fields from the schema and added the full model ID catalog plus `inferredFields`. Example failure input: “We spend $12k on Claude” — model invented token counts to match. Fix: instructions to estimate tokens/requests only, never dollars.

## 4. AI coding tools

I used Cursor (Claude/GPT agents) for scaffolding UI components, markdown deliverables, and test boilerplate. I did **not** trust it for pricing numbers, tier assignments, or lever ordering — those were hand-reviewed against provider pages. It once suggested double-counting caching savings on the pre-downgrade model; I caught that by writing the explicit “sequential levers” test comparing headline savings to naive lever sums.

## 5. Self-rating (1–10)

| Dimension | Score | Reason |
| --- | --- | --- |
| Discipline | 7 | Day 1 foundation is solid; remaining days need spread commits per brief. |
| Code quality | 8 | Typed modules, pure cost engine, Zod boundary on LLM output. |
| Design sense | 7 | Clear results hierarchy; needs screenshots polish post-deploy. |
| Problem-solving | 8 | Separated AI from math; honest low-savings messaging. |
| Product thinking | 8 | Email after results, share URLs, Meterline CTA thresholds. |