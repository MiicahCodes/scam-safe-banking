import { describe, it, expect } from "vitest";
import { fakeHoldDecision } from "../lib/fakeDecisions";
import type { Answers } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

// UP-10, UP-11, UP-13, UP-14: what happens after the scam questions.
// fakeHoldDecision is a placeholder for the real safe-send hold logic.

const ALL_NO: Answers = {
  "contacted-first": "no",
  pressured: "no",
  secret: "no",
  "gift-cards-or-crypto": "no",
};
const ONE_YES: Answers = { ...ALL_NO, "contacted-first": "yes" };

const CLEAN: MessageCheckResult = { codeVerdict: "sent", linkVerdict: "not-flagged" };
const NO_RECORD: MessageCheckResult = { codeVerdict: "no-record", linkVerdict: "not-flagged" };
const NO_CODE: MessageCheckResult = { codeVerdict: "no-code", linkVerdict: "not-flagged" };
const FLAGGED_LINK: MessageCheckResult = { codeVerdict: "sent", linkVerdict: "flagged" };

describe("fakeHoldDecision", () => {
  it("UP-10: all no and no message checked → proceed", () => {
    expect(fakeHoldDecision(ALL_NO, null)).toEqual({ outcome: "proceed", reason: null });
  });

  it("UP-11: one yes answer → hold because of the questions", () => {
    expect(fakeHoldDecision(ONE_YES, null)).toEqual({ outcome: "hold", reason: "questions" });
  });

  it("UP-14: all no and a clean message → proceed", () => {
    expect(fakeHoldDecision(ALL_NO, CLEAN)).toEqual({ outcome: "proceed", reason: null });
  });

  it("UP-14: one yes and a clean message → hold because of the questions", () => {
    expect(fakeHoldDecision(ONE_YES, CLEAN)).toEqual({ outcome: "hold", reason: "questions" });
  });

  it("UP-13: all no but the code has no record → hold because of the message", () => {
    expect(fakeHoldDecision(ALL_NO, NO_RECORD)).toEqual({
      outcome: "hold",
      reason: "suspicious-message",
    });
  });

  it("UP-13: all no but the message has no code → hold because of the message", () => {
    expect(fakeHoldDecision(ALL_NO, NO_CODE)).toEqual({
      outcome: "hold",
      reason: "suspicious-message",
    });
  });

  it("UP-13: all no but the link is flagged → hold because of the message", () => {
    expect(fakeHoldDecision(ALL_NO, FLAGGED_LINK)).toEqual({
      outcome: "hold",
      reason: "suspicious-message",
    });
  });

  it("UP-13: a suspicious message takes priority over a yes answer", () => {
    expect(fakeHoldDecision(ONE_YES, NO_RECORD)).toEqual({
      outcome: "hold",
      reason: "suspicious-message",
    });
  });
});
