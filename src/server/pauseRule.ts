import { LARGE_NEW_PAYEE_AMOUNT_CENTS } from "@/lib/limits";
import type { PauseDecision, PauseReason } from "@/types/payment";

export interface PauseRuleInput {
  isNewPayee: boolean;
  /** Amount in integer cents. */
  amountCents: number;
  memo: string;
}

/** Scam keywords that trigger a pause when found in the payment memo. */
const SCAM_KEYWORDS = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];

/**
 * Pure pause rule: no database, no side effects.
 * Pauses for a new payee at or above the limit, or when the memo contains a scam keyword.
 */
export function pauseRule(input: PauseRuleInput): PauseDecision {
  const memoLower = input.memo.toLowerCase();
  const reasons: PauseReason[] = [];

  if (input.isNewPayee && input.amountCents >= LARGE_NEW_PAYEE_AMOUNT_CENTS) {
    reasons.push({ kind: "new-payee-large-amount" });
  }

  for (const keyword of SCAM_KEYWORDS) {
    if (memoLower.includes(keyword)) {
      reasons.push({ kind: "memo-keyword", keyword });
    }
  }

  // Return every reason so the questions screen can explain all of them.
  return { decision: reasons.length > 0 ? "pause" : "pass", reasons };
}
