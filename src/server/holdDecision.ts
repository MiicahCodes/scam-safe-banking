import { isSuspiciousResult } from "../lib/isSuspiciousResult";
import type { Answers, HoldDecision } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

/**
 * Decides after the scam questions whether a payment is held.
 * Pure: no database or network.
 */
export function holdDecision(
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
