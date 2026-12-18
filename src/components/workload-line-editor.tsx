"use client";

import { defaultModelForProvider, modelsForProvider, PROVIDER_LABELS } from "@/lib/models";
import type { ProviderId, TaskType, WorkloadLine } from "@/lib/types";
import { TASK_TYPES, QUALITY_REQUIREMENTS } from "@/lib/types";

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

const QUALITY_LABELS = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
} as const;

export function WorkloadLineEditor({
  line,
  index,
  onChange,
  onRemove,
}: {
  line: WorkloadLine;
  index: number;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}) {
  const providerModels = modelsForProvider(line.provider);

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-slate-900">
      <legend className="px-1 text-sm font-semibold text-slate-800">
        Workload line {index + 1}
      </legend>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Provider">
          <select
            className="field"
            value={line.provider}
            onChange={(e) => {
              const provider = e.target.value as ProviderId;
              onChange({
                provider,
                modelId: defaultModelForProvider(provider),
              });
            }}
          >
            {(Object.keys(PROVIDER_LABELS) as ProviderId[]).map((p) => (
              <option key={p} value={p}>
                {PROVIDER_LABELS[p]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Current model" inferred={line.inferred?.modelId}>
          <select
            className="field"
            value={line.modelId}
            onChange={(e) => onChange({ modelId: e.target.value })}
          >
            {providerModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} ({m.tier})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Requests / month" inferred={line.inferred?.requestsPerMonth}>
          <input
            className="field"
            type="number"
            min={1}
            value={line.requestsPerMonth}
            onChange={(e) => onChange({ requestsPerMonth: Number(e.target.value) })}
          />
        </Field>
        <Field label="Task type" inferred={line.inferred?.taskType}>
          <select
            className="field"
            value={line.taskType}
            onChange={(e) => onChange({ taskType: e.target.value as TaskType })}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Avg input tokens" inferred={line.inferred?.avgInputTokens}>
          <input
            className="field"
            type="number"
            min={1}
            value={line.avgInputTokens}
            onChange={(e) => onChange({ avgInputTokens: Number(e.target.value) })}
          />
        </Field>
        <Field label="Avg output tokens" inferred={line.inferred?.avgOutputTokens}>
          <input
            className="field"
            type="number"
            min={0}
            value={line.avgOutputTokens}
            onChange={(e) => onChange({ avgOutputTokens: Number(e.target.value) })}
          />
        </Field>
        <Field label="Quality bar" inferred={line.inferred?.qualityRequirement}>
          <select
            className="field"
            value={line.qualityRequirement}
            onChange={(e) =>
              onChange({
                qualityRequirement: e.target.value as WorkloadLine["qualityRequirement"],
              })
            }
          >
            {QUALITY_REQUIREMENTS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABELS[q]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Repeated prefix %"
          hint="For prompt caching"
          inferred={line.inferred?.repeatedPrefixShare}
        >
          <input
            className="field"
            type="number"
            min={0}
            max={100}
            value={Math.round(line.repeatedPrefixShare * 100)}
            onChange={(e) =>
              onChange({ repeatedPrefixShare: Number(e.target.value) / 100 })
            }
          />
        </Field>
        <Field
          label="Batchable traffic %"
          hint="Can wait 24h"
          inferred={line.inferred?.batchableShare}
        >
          <input
            className="field"
            type="number"
            min={0}
            max={100}
            value={Math.round(line.batchableShare * 100)}
            onChange={(e) => onChange({ batchableShare: Number(e.target.value) / 100 })}
          />
        </Field>
      </div>
      {index > 0 ? (
        <button
          type="button"
          className="mt-3 text-sm text-red-600 hover:underline"
          onClick={onRemove}
        >
          Remove line
        </button>
      ) : null}
    </fieldset>
  );
}

function Field({
  label,
  hint,
  inferred,
  children,
}: {
  label: string;
  hint?: string;
  inferred?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-slate-700">
        {label}
        {inferred ? (
          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">
            AI inferred
          </span>
        ) : null}
      </span>
      {hint ? <span className="ml-1 text-xs text-slate-500">({hint})</span> : null}
      <div className="mt-1">{children}</div>
    </label>
  );
}