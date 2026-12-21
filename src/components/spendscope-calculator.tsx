"use client";

import { analyzeWorkload } from "@/lib/cost-engine";
import type { ReportResult, WorkloadLine } from "@/lib/types";
import { useWorkloadDraft } from "@/hooks/use-workload-draft";
import { useCallback, useState } from "react";
import { ResultsPanel } from "./results-panel";
import { WorkloadLineEditor } from "./workload-line-editor";

type Step = "input" | "review" | "results";

export function SpendScopeCalculator() {
  const { lines, hydrated, replaceLines, updateLine, addLine, removeLine } =
    useWorkloadDraft();
  const [step, setStep] = useState<Step>("input");
  const [description, setDescription] = useState("");
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadRole, setLeadRole] = useState("");
  const [leadBand, setLeadBand] = useState("");
  const [leadStatus, setLeadStatus] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [reportSaveError, setReportSaveError] = useState<string | null>(null);

  const runIntake = useCallback(async () => {
    setIntakeLoading(true);
    setIntakeError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIntakeError(data.error ?? "Intake failed");
        if (data.fallback) return;
        return;
      }
      replaceLines(data.workloads as WorkloadLine[]);
      setStep("review");
    } catch {
      setIntakeError("Network error. Use the manual form below.");
    } finally {
      setIntakeLoading(false);
    }
  }, [description, replaceLines]);

  const runCalculation = useCallback(async () => {
    setCalcLoading(true);
    setReportSaveError(null);
    setLeadStatus(null);
    const local = analyzeWorkload(lines);
    setResult(local);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workloads: lines }),
      });
      const data = await res.json();
      if (res.ok) {
        setReportId(data.id);
        setResult(data.result);
      } else {
        setReportId(null);
        setReportSaveError(
          [data.error, data.detail].filter(Boolean).join(" — ") ||
            "Could not save report on server. Set Supabase env vars on Vercel and try again.",
        );
      }
    } catch {
      setReportId(null);
      setReportSaveError("Network error while saving report.");
    }
    setStep("results");
    setCalcLoading(false);
  }, [lines]);

  const submitLead = useCallback(async () => {
    setLeadStatus(null);
    if (!leadEmail.trim() || !leadEmail.includes("@")) {
      setLeadStatus("Enter a valid email address.");
      return;
    }
    if (!reportId) {
      setLeadStatus(
        "Report is not saved on the server yet — email cannot be sent. On production you need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then click Calculate savings again.",
      );
      return;
    }
    setLeadSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          email: leadEmail.trim(),
          company: leadCompany,
          role: leadRole,
          spendBand: leadBand,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLeadStatus(data.error ?? "Failed to save your email.");
        return;
      }
      if (data.emailSent) {
        setLeadStatus("Saved — check your inbox for the report link.");
      } else if (data.reportUrl) {
        setLeadStatus(
          data.emailWarning
            ? `Lead saved. Email not sent — ${data.emailWarning} Your share link: ${data.reportUrl}`
            : `Lead saved. Email is not configured on the server. Share link: ${data.reportUrl}`,
        );
      } else {
        setLeadStatus("Saved.");
      }
    } catch {
      setLeadStatus("Network error. Try again or copy the share link above.");
    } finally {
      setLeadSubmitting(false);
    }
  }, [reportId, leadEmail, leadCompany, leadRole, leadBand]);

  if (!hydrated) {
    return <p className="text-slate-600">Loading saved draft…</p>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-3 text-center sm:text-left">
        <p className="text-sm font-medium uppercase tracking-wide text-blue-600">Meterline</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Find cheaper models without guessing
        </h1>
        <p className="text-lg text-slate-600">
          Describe your LLM workloads, review structured inputs, and get deterministic savings from
          model switches, caching, batching, and routing.
        </p>
      </header>

      {step !== "results" ? (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Describe it in plain English</h2>
            <p className="mt-1 text-sm text-slate-600">
              Optional AI intake — always review before we calculate. Max 2,000 characters.
            </p>
            <textarea
              className="field mt-3 min-h-[120px] w-full text-slate-900"
              placeholder="We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
              value={description}
              maxLength={2000}
              onChange={(e) => setDescription(e.target.value)}
              aria-describedby="intake-help"
            />
            <p id="intake-help" className="mt-1 text-xs text-slate-500">
              {description.length}/2000
            </p>
            {intakeError ? (
              <p className="mt-2 text-sm text-amber-800" role="alert">
                {intakeError}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!description.trim() || intakeLoading}
                onClick={runIntake}
                className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                {intakeLoading ? "Parsing…" : "Parse with AI"}
              </button>
              <button
                type="button"
                onClick={() => setStep("review")}
                className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium"
              >
                Skip to manual form
              </button>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Workload details</h2>
              <p className="text-sm text-slate-600">
                Form autosaves in your browser. Fields marked AI inferred came from intake.
              </p>
            </div>
            {lines.map((line, i) => (
              <WorkloadLineEditor
                key={line.id}
                line={line}
                index={i}
                onChange={(patch) => updateLine(line.id, patch)}
                onRemove={() => removeLine(line.id)}
              />
            ))}
            <button
              type="button"
              onClick={addLine}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              + Add another workload line
            </button>
            <button
              type="button"
              disabled={calcLoading}
              onClick={runCalculation}
              className="block w-full rounded-full bg-blue-600 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto sm:px-10"
            >
              {calcLoading ? "Calculating…" : "Calculate savings"}
            </button>
          </section>
        </>
      ) : null}

      {step === "results" && result ? (
        <>
          <ResultsPanel result={result} reportId={reportId} />
          <section className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900">
            <h3 className="text-lg font-semibold">Save this report</h3>
            <p className="mt-1 text-sm text-slate-600">
              Email only after you&apos;ve seen results. We&apos;ll send a link to your shareable report. On
              Resend&apos;s free test sender, delivery is limited to the email on your Resend account unless
              you verify a domain.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                className="field rounded-lg border border-slate-300 px-3 py-2 text-sm"
                type="email"
                placeholder="Work email *"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                required
              />
              <input
                className="field rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Company"
                value={leadCompany}
                onChange={(e) => setLeadCompany(e.target.value)}
              />
              <input
                className="field rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Role"
                value={leadRole}
                onChange={(e) => setLeadRole(e.target.value)}
              />
              <select
                className="field rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={leadBand}
                onChange={(e) => setLeadBand(e.target.value)}
              >
                <option value="">Monthly LLM spend band</option>
                <option value="under-500">Under $500</option>
                <option value="500-2k">$500 – $2k</option>
                <option value="2k-10k">$2k – $10k</option>
                <option value="10k-plus">$10k+</option>
              </select>
            </div>
            {reportSaveError ? (
              <p className="mt-3 text-sm text-amber-800" role="alert">
                {reportSaveError}
              </p>
            ) : null}
            <button
              type="button"
              disabled={leadSubmitting}
              onClick={submitLead}
              className="mt-4 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {leadSubmitting ? "Sending…" : "Email me this report"}
            </button>
            {leadStatus ? (
              <p className="mt-2 text-sm text-slate-800" role="status">
                {leadStatus}
              </p>
            ) : null}
            {result.isAlreadyEfficient ? (
              <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" className="rounded" />
                Tell me when prices drop for my stack
              </label>
            ) : null}
            <button
              type="button"
              className="mt-6 text-sm text-blue-600 hover:underline"
              onClick={() => setStep("input")}
            >
              ← Edit workloads
            </button>
          </section>
        </>
      ) : null}
    </div>
  );
}