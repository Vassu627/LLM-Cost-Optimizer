import { clientIp, rateLimit } from "@/lib/rate-limit";
import { attachLeadToReport } from "@/lib/storage";
import { NextResponse } from "next/server";
import { Resend } from "resend";

const FALLBACK_FROM = "onboarding@resend.dev";

/** Resend rejects quoted or malformed RESEND_FROM (common when pasting from .env). */
export function formatResendFrom(raw: string | undefined): string {
  let s = (raw ?? FALLBACK_FROM).trim();
  if (/^RESEND_FROM\s*=/.test(s)) {
    s = s.replace(/^RESEND_FROM\s*=\s*/, "").trim();
  }
  s = s.replace(/^["']|["']$/g, "").replace(/[“”‘’]/g, "'");
  const emailMatch = s.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (!emailMatch) {
    return FALLBACK_FROM;
  }
  const email = emailMatch[0];
  const name = s
    .replace(email, "")
    .replace(/[<>]/g, "")
    .trim()
    .replace(/\s+/g, " ");
  if (name.length > 0 && name.length <= 64 && !name.includes("@")) {
    return `${name} <${email}>`;
  }
  return email;
}

/** Short, actionable copy for Resend API errors shown in the UI. */
export function formatResendErrorMessage(msg: string): string {
  if (msg.includes("testing emails to your own email")) {
    const allowed = msg.match(/\(([^)]+@[^)]+)\)/)?.[1];
    return allowed
      ? `Resend test mode only sends to ${allowed}. Use that address, or verify a domain at resend.com/domains.`
      : "Resend test mode only sends to your Resend account email. Verify a domain to email other recipients.";
  }
  if (msg.includes("Invalid `from`") || msg.includes("from` field")) {
    return `${msg} — set Vercel RESEND_FROM to onboarding@resend.dev (no quotes), then redeploy.`;
  }
  return msg;
}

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

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    new URL(request.url).origin;
  const reportUrl = `${baseUrl}/report/${reportId}`;

  let emailSent = false;
  let emailWarning: string | undefined;

  if (!process.env.RESEND_API_KEY) {
    emailWarning = "RESEND_API_KEY not set on server";
  } else {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = formatResendFrom(process.env.RESEND_FROM);
    try {
      const { data, error } = await resend.emails.send({
        from,
        to: email,
        subject: "Your LLM cost report — SpendScope",
        html: `<p>Thanks for using SpendScope.</p><p><a href="${reportUrl}">View your savings report</a></p><p>— Meterline SpendScope</p>`,
      });
      if (error) {
        console.error("email failed", error);
        emailWarning = formatResendErrorMessage(error.message ?? "Resend error");
      } else if (data?.id) {
        emailSent = true;
      }
    } catch (e) {
      console.error("email failed", e);
      emailWarning = e instanceof Error ? e.message : "Resend request failed";
    }
  }

  return NextResponse.json({ ok: true, reportUrl, emailSent, emailWarning });
}