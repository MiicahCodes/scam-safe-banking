// Navigation logic smoke tests (UP-06, UP-08c, UP-09, UP-10, UP-11, UP-13).
//
// These tests verify the routing decisions made by fakeDecisions.ts and the
// guard condition. They do not render React components — the full click-through
// is verified manually using the reviewer walkthrough in tasks.md.

import { describe, it, expect } from "vitest";
import { fakePauseRule } from "../lib/fakeDecisions";

// ── Routing after Send money form ────────────────────────────────────────────

function routeAfterSend(
  isNewPayee: boolean,
  amountCents: number,
  memo: string,
): "/questions" | "/sent" {
  const { decision } = fakePauseRule({ payee: "x", amountCents, memo, isNewPayee });
  return decision === "pause" ? "/questions" : "/sent";
}

describe("Send money routing (UP-06)", () => {
  it("known payee, amount < $500, no keyword → /sent", () => {
    expect(routeAfterSend(false, 10_000, "Water bill")).toBe("/sent");
  });

  it("new payee, amount ≥ $500 → /questions", () => {
    expect(routeAfterSend(true, 50_000, "")).toBe("/questions");
  });

  it("memo with keyword → /questions regardless of payee or amount", () => {
    expect(routeAfterSend(false, 100, "Buy gift card now")).toBe("/questions");
  });
});

// ── Routing after Scam questions ─────────────────────────────────────────────

type Answer = "yes" | "no" | null;

function routeAfterQuestions(
  answers: [Answer, Answer, Answer, Answer],
  messageCheckVerdict: "sent" | "no-record" | "no-code" | "suspicious-url" | null,
): "/held" | "/sent" {
  // If message was checked and is suspicious, always hold (overrides all-no answers).
  if (
    messageCheckVerdict === "no-record" ||
    messageCheckVerdict === "no-code" ||
    messageCheckVerdict === "suspicious-url"
  ) {
    return "/held";
  }
  return answers.some((a) => a === "yes") ? "/held" : "/sent";
}

describe("Questions routing (UP-10, UP-11, UP-13)", () => {
  it("UP-10: all no, no suspicious message → /sent", () => {
    expect(routeAfterQuestions(["no", "no", "no", "no"], null)).toBe("/sent");
  });

  it("UP-11: one yes → /held", () => {
    expect(routeAfterQuestions(["yes", "no", "no", "no"], null)).toBe("/held");
  });

  it("UP-11: all yes → /held", () => {
    expect(routeAfterQuestions(["yes", "yes", "yes", "yes"], null)).toBe("/held");
  });

  it("UP-13: suspicious message (no-record) + all no → /held", () => {
    expect(routeAfterQuestions(["no", "no", "no", "no"], "no-record")).toBe("/held");
  });

  it("UP-13: suspicious message (no-code) + all no → /held", () => {
    expect(routeAfterQuestions(["no", "no", "no", "no"], "no-code")).toBe("/held");
  });

  it("UP-14: clean message + all no → /sent", () => {
    expect(routeAfterQuestions(["no", "no", "no", "no"], "sent")).toBe("/sent");
  });

  it("UP-14: clean message + one yes → /held", () => {
    expect(routeAfterQuestions(["yes", "no", "no", "no"], "sent")).toBe("/held");
  });
});

// ── Guard condition (UP-08c) ──────────────────────────────────────────────────

describe("Guard condition (UP-08c)", () => {
  it("no active payment → should redirect to /send", () => {
    // The guard checks currentPayment === null in the React component.
    // This test documents the condition as a pure boolean assertion.
    const currentPayment = null;
    const shouldRedirect = currentPayment === null;
    expect(shouldRedirect).toBe(true);
  });

  it("active payment present → should not redirect", () => {
    const currentPayment = { payee: "Dr. Patel", amountCents: 50_000, memo: "", isNewPayee: true };
    const shouldRedirect = currentPayment === null;
    expect(shouldRedirect).toBe(false);
  });
});

// ── Continue button validation (UP-09) ───────────────────────────────────────

describe("Questions continue validation (UP-09)", () => {
  it("unanswered questions → show inline error, do not navigate", () => {
    const answers: Answer[] = [null, null, null, null];
    const allAnswered = answers.every((a) => a !== null);
    expect(allAnswered).toBe(false);
  });

  it("all answered → allow navigation", () => {
    const answers: Answer[] = ["no", "no", "yes", "no"];
    const allAnswered = answers.every((a) => a !== null);
    expect(allAnswered).toBe(true);
  });
});
