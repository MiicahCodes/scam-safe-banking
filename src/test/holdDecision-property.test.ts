import { describe, it } from "vitest";
import * as fc from "fast-check";
import { holdDecision } from "../server/holdDecision";
import { QUESTIONS } from "../lib/questions";
import type { Answer, Answers, HoldDecision } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

const answerArb = fc.constantFrom<Answer>("yes", "no", null);

const answersArb: fc.Arbitrary<Answers> = fc.record(
  Object.fromEntries(QUESTIONS.map((q) => [q.id, answerArb])),
);

const messageCheckArb: fc.Arbitrary<MessageCheckResult | null> = fc.option(
  fc.record({
    id: fc.constant("check-1"),
    phoneVerdict: fc.constant<"no-numbers">("no-numbers"),
    codeVerdict: fc.constantFrom("sent", "no-record", "no-code"),
    linkVerdict: fc.constantFrom("flagged", "not-flagged"),
  }),
  { nil: null },
);

// Independent reference model, written from the requirements table rather than
// from the implementation, so a shared mistake cannot hide in both.
function expectedDecision(answers: Answers, check: MessageCheckResult | null): HoldDecision {
  const suspicious =
    check !== null && (check.codeVerdict !== "sent" || check.linkVerdict === "flagged");
  if (suspicious) return { outcome: "hold", reason: "suspicious-message" };
  if (Object.values(answers).some((a) => a === "yes")) {
    return { outcome: "hold", reason: "questions" };
  }
  return { outcome: "proceed", reason: null };
}

describe("holdDecision properties", () => {
  it("Feature: safe-send-backend, Property 1: The hold decision matches the reference table", async () => {
    // Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
    await fc.assert(
      fc.property(answersArb, messageCheckArb, (answers, check) => {
        const actual = holdDecision(answers, check);
        const expected = expectedDecision(answers, check);
        return actual.outcome === expected.outcome && actual.reason === expected.reason;
      }),
      { numRuns: 100 },
    );
  });
});
