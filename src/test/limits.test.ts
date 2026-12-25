import { describe, it, expect, vi } from "vitest";
import { fakePauseRule } from "../lib/fakeDecisions";
import { describePauseReason } from "../lib/pauseReasonText";
import type { CurrentPayment } from "../types/payment";

// UP-06 and UP-09a: the new payee limit is one constant. The rule and the words both follow it.
// The limits file is mocked to $1,000 so the test shows nothing else has "$500" written in.

vi.mock("../lib/limits", () => ({ LARGE_NEW_PAYEE_AMOUNT_CENTS: 100_000 }));

function newPayeePayment(amountCents: number): CurrentPayment {
  return { id: "pay-1", payee: "Alex Rivera", amountCents, memo: "", isNewPayee: true };
}

describe("New payee limit", () => {
  it("UP-06: a new payee below the limit passes", () => {
    expect(fakePauseRule(newPayeePayment(60_000)).decision).toBe("pass");
  });

  it("UP-06: a new payee at the limit is paused", () => {
    expect(fakePauseRule(newPayeePayment(100_000)).decision).toBe("pause");
  });

  it("UP-09a: the reason text shows the limit", () => {
    const text = describePauseReason({ kind: "new-payee-large-amount" });

    expect(text).toContain("$1,000");
    expect(text).not.toContain("$500");
  });
});
