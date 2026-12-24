import { describe, expect, it } from "vitest";
import { pauseRule, type PauseRuleInput } from "@/server/pauseRule";

const clean: PauseRuleInput = { isNewPayee: false, amountCents: 1_000, memo: "Thanks" };
const KEYWORDS = ["gift card", "crypto", "Bitcoin", "urgent", "emergency", "iTunes"];

describe("pauseRule", () => {
  it("SS-1.1: pauses a new payee at exactly 50,000 cents", () => {
    const result = pauseRule({ ...clean, isNewPayee: true, amountCents: 50_000 });
    expect(result.decision).toBe("pause");
    expect(result.reasons).toContainEqual({ kind: "new-payee-large-amount" });
  });

  it("SS-1.1: pauses a new payee well above 50,000 cents", () => {
    const result = pauseRule({ ...clean, isNewPayee: true, amountCents: 500_000 });
    expect(result.reasons).toContainEqual({ kind: "new-payee-large-amount" });
  });

  it("SS-1.2: does not pause a new payee at 49,999 cents", () => {
    const result = pauseRule({ ...clean, isNewPayee: true, amountCents: 49_999 });
    expect(result).toEqual({ decision: "pass", reasons: [] });
  });

  it("SS-1.3: does not pause a known payee at a large amount", () => {
    const result = pauseRule({ ...clean, isNewPayee: false, amountCents: 1_000_000 });
    expect(result).toEqual({ decision: "pass", reasons: [] });
  });

  it.each(KEYWORDS)("SS-1.4: pauses when the memo contains %s", (keyword) => {
    const result = pauseRule({ ...clean, memo: `please send ${keyword} today` });
    expect(result.decision).toBe("pause");
    expect(result.reasons).toContainEqual({ kind: "memo-keyword", keyword: keyword.toLowerCase() });
  });

  it("SS-1.4: matches keywords in any letter case", () => {
    const result = pauseRule({ ...clean, memo: "GiFt CaRd for my nephew" });
    expect(result.decision).toBe("pause");
    expect(result.reasons).toContainEqual({ kind: "memo-keyword", keyword: "gift card" });
  });

  it("SS-1.5: returns both reasons when the payee is new, large, and the memo has a keyword", () => {
    const result = pauseRule({ isNewPayee: true, amountCents: 60_000, memo: "urgent" });
    expect(result.decision).toBe("pause");
    expect(result.reasons).toEqual([
      { kind: "new-payee-large-amount" },
      { kind: "memo-keyword", keyword: "urgent" },
    ]);
  });

  it("SS-1.6: passes a clean payment with an empty reasons list", () => {
    expect(pauseRule(clean)).toEqual({ decision: "pass", reasons: [] });
  });

  it("SS-1.7: gives equal results for the same input twice", () => {
    const input: PauseRuleInput = { isNewPayee: true, amountCents: 60_000, memo: "Bitcoin" };
    expect(pauseRule(input)).toEqual(pauseRule(input));
    // A paused result guards against a stub that passes everything being "equal" trivially.
    expect(pauseRule(input).decision).toBe("pause");
  });
});
