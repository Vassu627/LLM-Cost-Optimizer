"use client";

import type { ReportResult } from "@/lib/types";
import { formatUsd } from "@/lib/utils";
import { LeverChart } from "./lever-chart";

export function ResultsPanel({
  result,
  reportId,
}: {
  result: ReportResult;
  reportId: string | null;
}) {
  /** Must match server render — do not use window.location (hydration mismatch). */
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "";

  return (
    <section className="space-y-8 text-slate-900" aria-labelledby="results-heading">
      <div
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3"
      >
        <Metric label="Current spend" value={formatUsd(result.currentMonthlyTotal)} sub="/month" />
        <Metric
          label="Optimised spend"
          value={formatUsd(result.optimisedMonthlyTotal)}
          sub="/month"
          accent
        />
        <Metric
          label="Annual savings"
          value={formatUsd(result.annualSavings)}
          sub={`${formatUsd(result.monthlySavings)}/mo`}
          highlight
        />
      </div>

      {result.isAlreadyEfficient ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Your stack already looks efficient (under $50/mo in realistic savings). We won&apos;t inflate
          numbers — consider a price-drop alert instead when you save your email.
        </p>
      ) : null}

      {result.showMeterlineCta ? (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6">
          <h3 className="text-lg font-semibold text-indigo-950">Capture more with Meterline</h3>
          <p className="mt-2 text-sm text-indigo-900">
            You&apos;re leaving over {formatUsd(result.monthlySavings)}/month on the table. Meterline routes
            workloads to the cheapest capable model and sells committed capacity at an extra 20% off list.
          </p>
          <a
            href="https://meterline.example/book"
            className="mt-4 inline-flex rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Book a 20‑min savings call
          </a>
        </div>
      ) : null}

      <div>
        <h3 id="results-heading" className="text-lg font-semibold text-slate-900">
          Savings by lever
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Applied in order: model switch → routing → caching → batch → committed capacity. Later levers use
          the post-optimization cost, so totals are not double-counted.
        </p>
        <LeverChart levers={result.leverTotals} />
      </div>

      <div className="space-y-6">
        {result.lines.map((line) => (
          <div
            key={line.lineId}
            className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="font-medium text-slate-900">{line.label}</h4>
              <span className="text-sm font-semibold text-emerald-700">
                Save {formatUsd(line.monthlySavings)}/mo
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {line.currentModelName} ({formatUsd(line.currentMonthlyCost)}) → {line.recommendedModelName} (
              {formatUsd(line.optimisedMonthlyCost)}). {line.reason}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm text-slate-900">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700">
                    <th className="py-2 pr-4 font-medium">Top models</th>
                    <th className="py-2 pr-4 font-medium">Est. /mo</th>
                    <th className="py-2 font-medium">Trade-off</th>
                  </tr>
                </thead>
                <tbody>
                  {line.topOptions.map((opt) => (
                    <tr key={opt.modelId} className="border-b border-slate-100 text-slate-900">
                      <td className="py-2 pr-4 font-medium text-slate-900">
                        {opt.displayName}
                        <span className="ml-2 text-xs font-normal text-slate-600">{opt.qualityTier}</span>
                      </td>
                      <td className="py-2 pr-4 font-medium text-slate-900">
                        {formatUsd(opt.monthlyCost)}
                      </td>
                      <td className="py-2 text-slate-700">{opt.tradeoff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {reportId && baseUrl ? (
        <p className="text-sm text-slate-600">
          Share:{" "}
          <a className="font-medium text-blue-600 underline" href={`/report/${reportId}`}>
            {baseUrl}/report/{reportId}
          </a>
        </p>
      ) : null}
    </section>
  );
}

function Metric({
  label,
  value,
  sub,
  accent,
  highlight,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  highlight?: boolean;
}) {
  return (
    <div>
      <div className="text-sm text-slate-500">{label}</div>
      <div
        className={`mt-1 text-3xl font-bold tracking-tight ${
          highlight ? "text-emerald-600" : accent ? "text-blue-600" : "text-slate-900"
        }`}
      >
        {value}
      </div>
      <div className="text-sm text-slate-500">{sub}</div>
    </div>
  );
}