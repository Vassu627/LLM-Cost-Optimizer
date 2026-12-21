import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { StoredReport } from "./types";

function normalizeSupabaseUrl(raw: string): string {
  let url = raw.trim().replace(/^["']|["']$/g, "");
  // Common copy-paste mistakes from dashboard / docs
  url = url.replace(/\/rest\/v1\/?$/i, "");
  url = url.replace(/\/$/, "");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
    console.warn(
      "SUPABASE_URL should look like https://YOUR-PROJECT-REF.supabase.co (no /rest/v1, no trailing slash)",
    );
  }
  return url;
}

function supabase(): SupabaseClient | null {
  const urlRaw = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!urlRaw || !key) return null;
  return createClient(normalizeSupabaseUrl(urlRaw), key);
}

const localDir = path.join(process.cwd(), ".data");

async function saveLocal(report: StoredReport): Promise<void> {
  await mkdir(localDir, { recursive: true });
  await writeFile(
    path.join(localDir, `${report.id}.json`),
    JSON.stringify(report, null, 2),
    "utf-8",
  );
}

async function loadLocal(id: string): Promise<StoredReport | null> {
  try {
    const raw = await readFile(path.join(localDir, `${id}.json`), "utf-8");
    return JSON.parse(raw) as StoredReport;
  } catch {
    return null;
  }
}

export async function saveReport(report: StoredReport): Promise<void> {
  const client = supabase();
  if (client) {
    const { error } = await client.from("reports").upsert({
      id: report.id,
      created_at: report.createdAt,
      payload: report,
      email: report.email ?? null,
    });
    if (error) {
      throw new Error(`Supabase reports upsert failed: ${error.message}`);
    }
    return;
  }
  await saveLocal(report);
}

export async function getReport(id: string): Promise<StoredReport | null> {
  const client = supabase();
  if (client) {
    const { data, error } = await client
      .from("reports")
      .select("payload")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return (data?.payload as StoredReport) ?? null;
  }
  return loadLocal(id);
}

export async function attachLeadToReport(
  id: string,
  lead: {
    email: string;
    company?: string;
    role?: string;
    spendBand?: string;
  },
): Promise<StoredReport | null> {
  const report = await getReport(id);
  if (!report) return null;
  const updated: StoredReport = {
    ...report,
    email: lead.email,
    company: lead.company,
    role: lead.role,
    spendBand: lead.spendBand,
  };
  await saveReport(updated);
  return updated;
}

export function publicReportView(
  report: StoredReport,
): Pick<StoredReport, "id" | "createdAt" | "workloads" | "result"> {
  const { id, createdAt, workloads, result } = report;
  return { id, createdAt, workloads, result };
}