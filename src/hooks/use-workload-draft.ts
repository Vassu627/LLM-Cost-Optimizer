"use client";

import { useCallback, useEffect, useState } from "react";
import { defaultModelForProvider } from "@/lib/models";
import type { WorkloadLine } from "@/lib/types";
import { nanoid } from "nanoid";

const STORAGE_KEY = "spendscope-workload-draft-v1";

export function emptyLine(): WorkloadLine {
  return {
    id: nanoid(10),
    provider: "openai",
    modelId: defaultModelForProvider("openai"),
    requestsPerMonth: 10000,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.35,
    batchableShare: 0.05,
  };
}

export function useWorkloadDraft() {
  const [lines, setLines] = useState<WorkloadLine[]>([emptyLine()]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as WorkloadLine[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setLines(parsed);
          }
        }
      } catch {
        /* ignore corrupt draft */
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const replaceLines = useCallback((next: WorkloadLine[]) => {
    setLines(next.length ? next : [emptyLine()]);
  }, []);

  const updateLine = useCallback((id: string, patch: Partial<WorkloadLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const addLine = useCallback(() => {
    setLines((prev) => [...prev, emptyLine()]);
  }, []);

  const removeLine = useCallback((id: string) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((l) => l.id !== id)));
  }, []);

  return { lines, hydrated, replaceLines, updateLine, addLine, removeLine };
}