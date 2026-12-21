import { SpendScopeCalculator } from "@/components/spendscope-calculator";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-4 py-10 text-slate-900 sm:py-16">
      <SpendScopeCalculator />

      <footer className="mx-auto mt-20 max-w-4xl border-t border-slate-200 pt-8 text-sm text-slate-500">
        <h2 className="text-base font-semibold text-slate-800">FAQ</h2>
        <dl className="mt-4 space-y-4">
          <div>
            <dt className="font-medium text-slate-700">Is my data stored?</dt>
            <dd className="mt-1">
              Workloads autosave locally until you run a report. Saved reports live in our database;
              public share links omit email and company name.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">How accurate is this?</dt>
            <dd className="mt-1">
              Prices come from provider list rates (see PRICING_SOURCES.md). Recommendations use
              published benchmarks mapped in MODEL_TIERS.md — edit inputs if your quality bar differs.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Does this call an LLM for math?</dt>
            <dd className="mt-1">
              No. Only the optional intake parser uses an LLM; savings numbers are 100% deterministic code.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">What is Meterline?</dt>
            <dd className="mt-1">
              A fictional company for this assignment: committed LLM capacity and a routing gateway at a
              discount.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Can I use this without AI intake?</dt>
            <dd className="mt-1">
              Yes — skip intake and fill the structured form manually anytime.
            </dd>
          </div>
        </dl>
      </footer>
    </main>
  );
}