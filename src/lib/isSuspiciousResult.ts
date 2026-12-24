import type { MessageCheckResult } from "../types/messageCheck";

/**
 * A message check counts as suspicious when there is no code, the code is not
 * in the log, or the link is flagged. An unflagged link alone does not count.
 */
export function isSuspiciousResult(result: MessageCheckResult): boolean {
  return result.codeVerdict !== "sent" || result.linkVerdict === "flagged";
}
