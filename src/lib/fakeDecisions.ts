// TEMPORARY PLACEHOLDER — prototype only.
//
// These functions will be replaced by:
//   src/server/pauseRule.ts   — the real pause rule (test-first, no DB)
//   src/server/messageCheck.ts — the real message check (test-first, with caching)
//
// Do not add business logic here. If you need to adjust the prototype
// behaviour, change the fake data in src/lib/prototypeData.ts instead.

import { LARGE_NEW_PAYEE_AMOUNT_CENTS } from "./limits";
import { SENT_MESSAGES, SEEDED_BAD_URL } from "./prototypeData";
import type {
  Answers,
  CurrentPayment,
  HoldDecision,
  PauseDecision,
  PauseReason,
} from "../types/payment";
import type { LinkVerdict, MessageCheckResult } from "../types/messageCheck";

/** Scam keywords that trigger a pause when found in the payment memo. */
const SCAM_KEYWORDS = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];

/**
 * Fake pause rule.
 * Pauses when:
 *   1. New payee AND amount ≥ the new payee limit (see limits.ts), OR
 *   2. Memo contains a scam keyword (case-insensitive).
 */
export function fakePauseRule(payment: CurrentPayment): PauseDecision {
  const memoLower = payment.memo.toLowerCase();
  const reasons: PauseReason[] = [];

  if (payment.isNewPayee && payment.amountCents >= LARGE_NEW_PAYEE_AMOUNT_CENTS) {
    reasons.push({ kind: "new-payee-large-amount" });
  }

  for (const keyword of SCAM_KEYWORDS) {
    if (memoLower.includes(keyword)) {
      reasons.push({ kind: "memo-keyword", keyword });
    }
  }

  // Return every reason, not just the first, so the questions screen can explain all of them.
  return { decision: reasons.length > 0 ? "pause" : "pass", reasons };
}

/**
 * Fake message check.
 * Looks up the reference code in the in-memory sent-message log and
 * checks the message body for the seeded bad URL. The two results are
 * returned as separate fields.
 *
 * @param code     The reference code the user entered (e.g. "HBL-2026-0892").
 * @param body     The full message text the user pasted.
 */
export function fakeMessageCheck(code: string, body: string): MessageCheckResult {
  const linkVerdict: LinkVerdict = body.includes(SEEDED_BAD_URL) ? "flagged" : "not-flagged";

  // People type codes by hand from a message, so ignore spaces and letter case.
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { codeVerdict: "no-code", linkVerdict };
  }

  const match = SENT_MESSAGES.find((m) => m.code === normalized);
  if (!match) {
    return { codeVerdict: "no-record", linkVerdict };
  }

  return {
    codeVerdict: "sent",
    linkVerdict,
    date: match.date,
    subject: match.subject,
  };
}

/**
 * A message check counts as suspicious when there is no code, the code is not
 * in the log, or the link is flagged. An unflagged link alone does not count.
 */
export function isSuspiciousResult(result: MessageCheckResult): boolean {
  return result.codeVerdict !== "sent" || result.linkVerdict === "flagged";
}

/**
 * Fake hold decision, made after the scam questions.
 * Holds when a message check was suspicious (even if every answer is no), or when any answer is yes.
 */
export function fakeHoldDecision(
  answers: Answers,
  messageCheck: MessageCheckResult | null,
): HoldDecision {
  // A suspicious message wins over the answers: scammers coach people on what to say,
  // but they cannot fake a code from our log.
  if (messageCheck && isSuspiciousResult(messageCheck)) {
    return { outcome: "hold", reason: "suspicious-message" };
  }
  if (Object.values(answers).some((answer) => answer === "yes")) {
    return { outcome: "hold", reason: "questions" };
  }
  return { outcome: "proceed", reason: null };
}
