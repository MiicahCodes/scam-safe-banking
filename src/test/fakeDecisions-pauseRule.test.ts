import { describe, it, expect } from "vitest";
import { fakePauseRule } from "../lib/fakeDecisions";
import type { CurrentPayment } from "../types/payment";

// These tests cover UP-06 and UP-26.
// fakePauseRule is a placeholder for src/server/pauseRule.ts.

function payment(amountCents: number, memo: string, isNewPayee: boolean): CurrentPayment {
  return { id: "pay-1", payee: "Test payee", amountCents, memo, isNewPayee };
}

describe("fakePauseRule — new payee and amount rule", () => {
  it("UP-06: pauses when new payee AND amount ≥ $500", () => {
    expect(fakePauseRule(payment(50_000, "", true)).decision).toBe("pause");
  });

  it("UP-06: does not pause when known payee AND amount ≥ $500", () => {
    expect(fakePauseRule(payment(50_000, "", false)).decision).toBe("pass");
  });

  it("UP-06: does not pause at $499.99 with a new payee", () => {
    expect(fakePauseRule(payment(49_999, "", true)).decision).toBe("pass");
  });
});

describe("fakePauseRule — scam keyword rule", () => {
  const KEYWORDS = ["gift card", "crypto", "Bitcoin", "urgent", "emergency", "iTunes"];

  for (const keyword of KEYWORDS) {
    it(`UP-06: pauses when memo contains "${keyword}"`, () => {
      expect(fakePauseRule(payment(100, `Please send ${keyword} now`, false)).decision).toBe(
        "pause",
      );
    });
  }

  it("UP-06: keyword match is case-insensitive", () => {
    expect(fakePauseRule(payment(100, "Buy GIFT CARD for me", false)).decision).toBe("pause");
  });

  it("UP-06: does not pause when the memo has no keyword (known payee, low amount)", () => {
    expect(fakePauseRule(payment(10_000, "Thank you for the visit", false)).decision).toBe(
      "pass",
    );
  });
});

describe("fakePauseRule — reasons", () => {
  it("UP-26: a new payee with amount ≥ $500 gives the new-payee reason", () => {
    expect(fakePauseRule(payment(60_000, "", true)).reasons).toEqual([
      { kind: "new-payee-large-amount" },
    ]);
  });

  it("UP-26: a keyword gives a reason that names the keyword", () => {
    expect(fakePauseRule(payment(100, "Buy a gift card", false)).reasons).toEqual([
      { kind: "memo-keyword", keyword: "gift card" },
    ]);
  });

  it("UP-26: the keyword is reported in lower case even when the memo is not", () => {
    expect(fakePauseRule(payment(100, "BITCOIN please", false)).reasons).toEqual([
      { kind: "memo-keyword", keyword: "bitcoin" },
    ]);
  });

  it("UP-26: when both conditions apply, both reasons are returned", () => {
    expect(fakePauseRule(payment(60_000, "urgent", true)).reasons).toEqual([
      { kind: "new-payee-large-amount" },
      { kind: "memo-keyword", keyword: "urgent" },
    ]);
  });

  it("UP-26: two keywords in one memo give two reasons", () => {
    const reasons = fakePauseRule(payment(100, "urgent gift card", false)).reasons;
    expect(reasons).toHaveLength(2);
  });

  it("UP-26: a payment that passes has no reasons", () => {
    expect(fakePauseRule(payment(10_000, "Water bill", false))).toEqual({
      decision: "pass",
      reasons: [],
    });
  });

  it("UP-26: a known payee with a large amount has no reasons", () => {
    expect(fakePauseRule(payment(90_000, "", false)).reasons).toEqual([]);
  });
});
