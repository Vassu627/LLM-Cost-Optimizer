"use client";

import { useSyncExternalStore } from "react";
import type { LeverBreakdown } from "@/lib/types";
import { formatUsd } from "@/lib/utils";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const LABELS: Record<keyof LeverBreakdown, string> = {
  downgrade: "Model switch",
  routing: "Smart routing",
  caching: "Prompt cache",
  batch: "Batch jobs",
  committed: "Committed use (20%)",
};

function subscribeNoop() {
  return () => {};
}

export function LeverChart({ levers }: { levers: LeverBreakdown }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const data = (Object.keys(LABELS) as (keyof LeverBreakdown)[]).map((key) => ({
    name: LABELS[key],
    savings: Math.round(levers[key]),
  }));

  if (!mounted) {
    return (
      <div
        className="flex h-64 w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500"
        aria-label="Savings by optimization lever"
      >
        Loading chart…
      </div>
    );
  }

  return (
    <div className="h-64 w-full" aria-label="Savings by optimization lever">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 48 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
          <YAxis tickFormatter={(v) => `$${v}`} width={56} />
          <Tooltip formatter={(v) => formatUsd(Number(v ?? 0))} />
          <Bar dataKey="savings" fill="#2563eb" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}