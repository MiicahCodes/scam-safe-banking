// Shared message check types. Defined once here and imported everywhere.

/** What the sent-message log says about the reference code. */
export type CodeVerdict = "sent" | "no-record" | "no-code";

/** What the link check says. Kept separate so a flagged link never hides the code result. */
export type LinkVerdict = "flagged" | "not-flagged" | "could-not-check" | "no-links";
/** What the phone check says. Informational only; never makes a message suspicious. */
export type PhoneVerdict = "reported" | "not-found" | "could-not-check" | "no-numbers";
/** Outcome for one link from the Safe Browsing client. */
export type LinkOutcome = "flagged" | "not-flagged" | "could-not-check";
/** Outcome for one phone number from the FCC client. */
export type PhoneOutcome = "reported" | "not-found" | "could-not-check";

export interface MessageCheckResult {
  id: string;
  codeVerdict: CodeVerdict;
  linkVerdict: LinkVerdict;
  phoneVerdict: PhoneVerdict;
  /** ISO time the matched message was sent. Only present when codeVerdict is "sent". */
  sentAt?: string;
  /** Deprecated display date from the browser fake; removed in task 10. */
  date?: string;
  /** Only present when codeVerdict is "sent". */
  subject?: string;
}
