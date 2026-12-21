import { describe, expect, it } from "vitest";
import { formatResendFrom } from "./route";

describe("formatResendFrom", () => {
  it("accepts plain email", () => {
    expect(formatResendFrom("onboarding@resend.dev")).toBe(
      "onboarding@resend.dev",
    );
  });

  it("strips wrapping quotes from .env style values", () => {
    expect(formatResendFrom('"SpendScope <onboarding@resend.dev>"')).toBe(
      "SpendScope <onboarding@resend.dev>",
    );
  });

  it("falls back when invalid", () => {
    expect(formatResendFrom("SpendScope")).toBe("onboarding@resend.dev");
  });

  it("strips accidental .env line paste", () => {
    expect(
      formatResendFrom('RESEND_FROM=onboarding@resend.dev'),
    ).toBe("onboarding@resend.dev");
  });

  it("uses plain email when Vercel value was truncated before <", () => {
    expect(formatResendFrom("SpendScope")).toBe("onboarding@resend.dev");
  });
});