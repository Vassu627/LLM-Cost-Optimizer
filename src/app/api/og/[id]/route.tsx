import { getReport } from "@/lib/storage";
import { formatUsd } from "@/lib/utils";
import { ImageResponse } from "next/og";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const report = await getReport(id);
  const savings = report?.result.monthlySavings ?? 0;
  const annual = report?.result.annualSavings ?? savings * 12;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 64,
          background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)",
          color: "white",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ fontSize: 36, opacity: 0.85 }}>SpendScope · Meterline</div>
        <div style={{ fontSize: 72, fontWeight: 700, marginTop: 24 }}>
          {formatUsd(savings)}/mo saved
        </div>
        <div style={{ fontSize: 40, marginTop: 16, opacity: 0.9 }}>
          {formatUsd(annual)}/year on your LLM stack
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}