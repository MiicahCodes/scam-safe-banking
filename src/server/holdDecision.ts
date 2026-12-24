import type { Answers, HoldDecision } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

// STUB: the real decision is added in the next task. It always proceeds for now.
export function holdDecision(
  answers: Answers,
  messageCheck: MessageCheckResult | null,
): HoldDecision {
  void answers;
  void messageCheck;
  return { outcome: "proceed", reason: null };
}
