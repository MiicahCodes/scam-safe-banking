// TEMPORARY PLACEHOLDER — prototype only.
//
// These functions will be replaced by:
//   src/server/pauseRule.ts   — the real pause rule (test-first, no DB)
//   src/server/messageCheck.ts — the real message check (test-first, with caching)
//
// Do not add business logic here. If you need to adjust the prototype
// behaviour, change the fake data in src/lib/prototypeData.ts instead.

import { SENT_MESSAGES, SEEDED_BAD_URL } from "./prototypeData";
import type { CurrentPayment, PauseDecision } from "../types/payment";
import type { LinkVerdict, MessageCheckResult } from "../types/messageCheck";

/** Scam keywords that trigger a pause when found in the payment memo. */
const SCAM_KEYWORDS = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];

/**
 * Fake pause rule.
 * Pauses when:
 *   1. New payee AND amount ≥ $500 (50_000 cents), OR
 *   2. Memo contains a scam keyword (case-insensitive).
 */
export function fakePauseRule(payment: CurrentPayment): PauseDecision {
  const memoLower = payment.memo.toLowerCase();
  const hasKeyword = SCAM_KEYWORDS.some((kw) => memoLower.includes(kw));
  const isLargeNewPayee = payment.isNewPayee && payment.amountCents >= 50_000;

  // STUB for the failing-test commit: the decision is right, the reasons are not filled in yet.
  return { decision: hasKeyword || isLargeNewPayee ? "pause" : "pass", reasons: [] };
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
