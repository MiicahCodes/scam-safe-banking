import type { PauseDecision } from "@/types/payment";

export interface PauseRuleInput {
  isNewPayee: boolean;
  /** Amount in integer cents. */
  amountCents: number;
  memo: string;
}

// Stub: the real rule arrives in task 2.2. Passing everything keeps the build green
// while the example tests fail for the right reason.
export function pauseRule(input: PauseRuleInput): PauseDecision {
  void input;
  return { decision: "pass", reasons: [] };
}
