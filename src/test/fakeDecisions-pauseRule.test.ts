import { describe, it, expect } from "vitest";
import { fakePauseRule } from "../lib/fakeDecisions";

// These tests cover UP-06.
// fakePauseRule is a placeholder for src/server/pauseRule.ts.

const KNOWN_PAYEES = ["water-board", "dr-patel", "corner-deli"];

function payment(
  payeeId: string,
  amountCents: number,
  memo: string,
  isNewPayee: boolean,
) {
  return { payeeId, amountCents, memo, isNewPayee };
}

describe("fakePauseRule — amount + new payee rule", () => {
  it("UP-06: pauses when new payee AND amount ≥ $500", () => {
    expect(fakePauseRule(payment("new-person", 50_000, "", true))).toBe("pause");
  });

  it("UP-06: does not pause when known payee AND amount ≥ $500", () => {
    expect(
      fakePauseRule(payment(KNOWN_PAYEES[0], 50_000, "", false)),
    ).toBe("pass");
  });

  it("UP-06: does not pause when new payee AND amount < $500", () => {
    expect(fakePauseRule(payment("new-person", 49_999, "", true))).toBe("pass");
  });

  it("UP-06: pauses at exactly $500 with new payee", () => {
    expect(fakePauseRule(payment("new-person", 50_000, "", true))).toBe("pause");
  });

  it("UP-06: does not pause at $499.99 with new payee", () => {
    expect(fakePauseRule(payment("new-person", 49_999, "", true))).toBe("pass");
  });
});

describe("fakePauseRule — scam keyword rule", () => {
  const KEYWORDS = ["gift card", "crypto", "Bitcoin", "urgent", "emergency", "iTunes"];

  for (const keyword of KEYWORDS) {
    it(`UP-06: pauses when memo contains "${keyword}"`, () => {
      expect(
        fakePauseRule(payment(KNOWN_PAYEES[0], 100, `Please send ${keyword} now`, false)),
      ).toBe("pause");
    });
  }

  it("UP-06: keyword match is case-insensitive", () => {
    expect(
      fakePauseRule(payment(KNOWN_PAYEES[0], 100, "Buy GIFT CARD for me", false)),
    ).toBe("pause");
  });

  it("UP-06: does not pause when memo contains no keyword (known payee, low amount)", () => {
    expect(
      fakePauseRule(payment(KNOWN_PAYEES[1], 10_000, "Thank you for the visit", false)),
    ).toBe("pass");
  });

  it("UP-06: keyword in memo overrides even a known payee with low amount", () => {
    expect(
      fakePauseRule(payment(KNOWN_PAYEES[0], 100, "Pay me in Bitcoin please", false)),
    ).toBe("pause");
  });
});
