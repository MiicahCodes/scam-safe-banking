// TEMPORARY PLACEHOLDER — prototype only.
//
// These functions will be replaced by:
//   src/server/pauseRule.ts   — the real pause rule (test-first, no DB)
//   src/server/messageCheck.ts — the real message check (test-first, with caching)
//
// Do not add business logic here. If you need to adjust the prototype
// behaviour, change the fake data in src/lib/prototypeData.ts instead.

import { KNOWN_PAYEES, SENT_MESSAGES, SEEDED_BAD_URL } from "./prototypeData";

/** Scam keywords that trigger a pause when found in the payment memo. */
const SCAM_KEYWORDS = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];

export interface PauseRuleInput {
  payeeId: string;
  amountCents: number;
  memo: string;
  isNewPayee: boolean;
}

/**
 * Fake pause rule.
 * Pauses when:
 *   1. New payee AND amount ≥ $500 (50_000 cents), OR
 *   2. Memo contains a scam keyword (case-insensitive).
 */
export function fakePauseRule(payment: PauseRuleInput): "pause" | "pass" {
  const memoLower = payment.memo.toLowerCase();
  const hasKeyword = SCAM_KEYWORDS.some((kw) => memoLower.includes(kw));
  if (hasKeyword) return "pause";

  if (payment.isNewPayee && payment.amountCents >= 50_000) return "pause";

  return "pass";
}

// Keep the known payee list accessible for screens that need to look up names.
export { KNOWN_PAYEES };

// ── Message check ────────────────────────────────────────────────────────────

export type MessageVerdict = "sent" | "no-record" | "no-code";
export type UrlVerdict = "suspicious-url" | "ok";

export interface MessageCheckResult {
  verdict: MessageVerdict;
  urlVerdict: UrlVerdict;
  /** Only present when verdict is "sent". */
  date?: string;
  /** Only present when verdict is "sent". */
  subject?: string;
}

/**
 * Fake message check.
 * Looks up the reference code in the in-memory sent-message log and
 * checks the message body for the seeded bad URL.
 *
 * @param code     The reference code the user entered (e.g. "HBL-2026-0892").
 * @param body     The full message text the user pasted.
 */
export function fakeMessageCheck(code: string, body: string): MessageCheckResult {
  const urlVerdict: UrlVerdict = body.includes(SEEDED_BAD_URL) ? "suspicious-url" : "ok";

  const trimmed = code.trim();
  if (!trimmed) {
    return { verdict: "no-code", urlVerdict };
  }

  const match = SENT_MESSAGES.find((m) => m.code === trimmed);
  if (!match) {
    return { verdict: "no-record", urlVerdict };
  }

  return {
    verdict: "sent",
    urlVerdict,
    date: match.date,
    subject: match.subject,
  };
}
