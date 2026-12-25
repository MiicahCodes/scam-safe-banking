// TEMPORARY PLACEHOLDER — prototype only.
//
// The pause rule and the hold decision now live in src/server/ (pauseRule.ts, holdDecision.ts)
// and are reached through the API. Only the fake message check is left here. The Check a message
// spec replaces it with src/server/messageCheck.ts (test-first, with caching).
//
// Do not add business logic here. If you need to adjust the prototype
// behaviour, change the fake data in src/lib/prototypeData.ts instead.
import { SENT_MESSAGES, SEEDED_BAD_URL } from "./prototypeData";
import type { LinkVerdict, MessageCheckResult } from "../types/messageCheck";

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
    return { id: "fake", codeVerdict: "no-code", linkVerdict, phoneVerdict: "no-numbers" };
  }

  const match = SENT_MESSAGES.find((m) => m.code === normalized);
  if (!match) {
    return { id: "fake", codeVerdict: "no-record", linkVerdict, phoneVerdict: "no-numbers" };
  }

  return {
    id: "fake",
    codeVerdict: "sent",
    linkVerdict,
    phoneVerdict: "no-numbers",
    date: match.date,
    subject: match.subject,
  };
}
