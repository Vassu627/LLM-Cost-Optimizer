import { analyzeWorkload } from "@/lib/cost-engine";
import { saveReport } from "@/lib/storage";
import type { WorkloadLine } from "@/lib/types";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let workloads: WorkloadLine[];
  try {
    const body = await request.json();
    workloads = body.workloads;
    if (!Array.isArray(workloads) || workloads.length === 0) {
      return NextResponse.json({ error: "workloads required" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const result = analyzeWorkload(workloads);
  const id = nanoid(12);
  const report = {
    id,
    createdAt: new Date().toISOString(),
    workloads,
    result,
  };

  try {
    await saveReport(report);
  } catch (err) {
    const detail = err instanceof Error ? err.message : "unknown error";
    console.error("saveReport failed", err);
    return NextResponse.json(
      {
        error:
          "Failed to store report. Set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY on Vercel, run supabase/schema.sql, redeploy, then Calculate again.",
        detail,
      },
      { status: 503 },
    );
  }

  return NextResponse.json({ id, result });
}