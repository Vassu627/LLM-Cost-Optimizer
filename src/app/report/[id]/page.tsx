import { ResultsPanel } from "@/components/results-panel";
import { getReport, publicReportView } from "@/lib/storage";
import { formatUsd } from "@/lib/utils";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return { title: "Report not found" };

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const savings = report.result.monthlySavings;

  return {
    title: `${formatUsd(savings)}/mo LLM savings — SpendScope`,
    description: `See how ${formatUsd(report.result.annualSavings)}/year could be saved on this LLM workload.`,
    openGraph: {
      title: `${formatUsd(savings)}/mo saved on LLM spend`,
      description: "SpendScope by Meterline — model, cache, batch, and routing recommendations.",
      images: [`${base}/api/og/${id}`],
      url: `${base}/report/${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${formatUsd(savings)}/mo LLM savings`,
      images: [`${base}/api/og/${id}`],
    },
  };
}

export default async function PublicReportPage({ params }: Props) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();

  const pub = publicReportView(report);

  return (
    <main className="mx-auto max-w-4xl bg-white px-4 py-12 text-slate-900">
      <p className="text-sm font-medium text-blue-600">SpendScope · shared report</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">LLM cost optimization snapshot</h1>
      <ResultsPanel result={pub.result} reportId={id} />
    </main>
  );
}