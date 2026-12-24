import { formatWholeDollars } from "./format";
import { LARGE_NEW_PAYEE_AMOUNT_CENTS } from "./limits";
import type { PauseReason } from "../types/payment";

/**
 * Plain-language text for a pause reason. Calm and direct, with no alarm wording.
 * The pause rule returns codes; the words live here so they can change without touching the rule.
 */
export function describePauseReason(reason: PauseReason): string {
  switch (reason.kind) {
    case "new-payee-large-amount":
      return `You're paying someone new, and the amount is ${formatWholeDollars(LARGE_NEW_PAYEE_AMOUNT_CENTS)} or more.`;
    case "memo-keyword":
      return `The note mentions "${reason.keyword}".`;
  }
}
