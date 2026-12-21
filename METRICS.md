# Metrics

**North Star:** **Qualified reports saved with email** per month — a user who saw full results and left contact info. It proxies both value delivered and sales-ready leads, without vanity DAU.

SpendScope is used episodically (budget cycles, price hikes), so daily active users mislead.

## Input metrics

1. **Report completion rate** — visitors who click “Calculate savings” and reach results / unique sessions.  
2. **Email capture rate** — saved emails / completed reports (expect 8–15% if results feel credible).  
3. **High-intent share** — % of reports with ≥$1k/mo savings (drives Meterline CTA and pipeline).

## Instrument first

- Funnel events: `intake_started`, `intake_success`, `intake_fallback`, `report_created`, `email_saved`, `og_link_copied`.  
- Attach `reportId`, `monthly_savings_band`, and provider mix (no prompt text).  
- Server-side LLM spend and rate-limit hits for cost safety monitoring.

## Change direction if

- **&lt;3% email capture** after 200 reports → results lack trust (pricing/tier backlash) or CTA friction.  
- **&lt;10% of reports show ≥$200/mo savings** → intake defaults too conservative or ICP mismatch (hobby projects).  
- **Call booking rate &lt;5%** among ≥$1k segment → Meterline offer weak or savings math challenged in sales calls.