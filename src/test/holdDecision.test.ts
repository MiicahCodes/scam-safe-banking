import { describe, it, expect } from "vitest";
import { holdDecision } from "../server/holdDecision";
import type { Answers } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

const ALL_NO: Answers = {
  "contacted-first": "no",
  pressured: "no",
  secret: "no",
  "gift-cards-or-crypto": "no",
};
const ONE_YES: Answers = { ...ALL_NO, secret: "yes" };
const CLEAN: MessageCheckResult = { id: "check-1", codeVerdict: "sent", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
const NO_CODE: MessageCheckResult = { id: "check-1", codeVerdict: "no-code", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
const NO_RECORD: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
const FLAGGED: MessageCheckResult = { id: "check-1", codeVerdict: "sent", linkVerdict: "flagged", phoneVerdict: "no-numbers" };
const SUSPICIOUS_HOLD = { outcome: "hold", reason: "suspicious-message" };

describe("holdDecision", () => {
  it("SS-2.1: holds for a suspicious message when every answer is no", () => {
    expect(holdDecision(ALL_NO, NO_RECORD)).toEqual(SUSPICIOUS_HOLD);
  });

  it("SS-2.1: holds for a suspicious message when some answers are yes", () => {
    expect(holdDecision(ONE_YES, NO_RECORD)).toEqual(SUSPICIOUS_HOLD);
  });

  it("SS-2.2: holds with questions when any answer is yes and there is no message check", () => {
    expect(holdDecision(ONE_YES, null)).toEqual({ outcome: "hold", reason: "questions" });
  });

  it("SS-2.2: holds with questions when any answer is yes and the message is clean", () => {
    expect(holdDecision(ONE_YES, CLEAN)).toEqual({ outcome: "hold", reason: "questions" });
  });

  it("SS-2.3: proceeds when every answer is no and there is no message check", () => {
    expect(holdDecision(ALL_NO, null)).toEqual({ outcome: "proceed", reason: null });
  });

  it("SS-2.4: treats a sent code with an unflagged link as not suspicious", () => {
    expect(holdDecision(ALL_NO, CLEAN)).toEqual({ outcome: "proceed", reason: null });
  });

  it("SS-2.5: treats a no-code verdict as suspicious", () => {
    expect(holdDecision(ALL_NO, NO_CODE)).toEqual(SUSPICIOUS_HOLD);
  });

  it("SS-2.5: treats a no-record verdict as suspicious", () => {
    expect(holdDecision(ALL_NO, NO_RECORD)).toEqual(SUSPICIOUS_HOLD);
  });

  it("SS-2.5: treats a flagged link as suspicious", () => {
    expect(holdDecision(ALL_NO, FLAGGED)).toEqual(SUSPICIOUS_HOLD);
  });
});
