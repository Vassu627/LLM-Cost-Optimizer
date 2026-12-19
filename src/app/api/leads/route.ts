import { clientIp, rateLimit } from "@/lib/rate-limit";
import { attachLeadToReport, getReport } from "@/lib/storage";
import { NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = rateLimit(ip);
  if (!limited.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const body = await request.json();
  const { reportId, email, company, role, spendBand } = body as {
    reportId?: string;
    email?: string;
    company?: string;
    role?: string;
    spendBand?: string;
  };

  if (!reportId || !email?.includes("@")) {
    return NextResponse.json({ error: "reportId and valid email required" }, { status: 400 });
  }

  const updated = await attachLeadToReport(reportId, {
    email,
    company,
    role,
    spendBand,
  });

  if (!updated) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const reportUrl = `${baseUrl}/report/${reportId}`;

  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    try {
      await resend.emails.send({
        from: process.env.RESEND_FROM ?? "SpendScope <onboarding@resend.dev>",
        to: email,
        subject: "Your LLM cost report — SpendScope",
        html: `<p>Thanks for using SpendScope.</p><p><a href="${reportUrl}">View your savings report</a></p><p>— Meterline SpendScope</p>`,
      });
    } catch (e) {
      console.error("email failed", e);
    }
  }

  return NextResponse.json({ ok: true, reportUrl });
}