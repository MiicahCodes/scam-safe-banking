// Shared message check types. Defined once here and imported everywhere.

/** What the sent-message log says about the reference code. */
export type CodeVerdict = "sent" | "no-record" | "no-code";

/** What the link check says. Kept separate so a flagged link never hides the code result. */
export type LinkVerdict = "flagged" | "not-flagged";

export interface MessageCheckResult {
  codeVerdict: CodeVerdict;
  linkVerdict: LinkVerdict;
  /** Only present when codeVerdict is "sent". */
  date?: string;
  /** Only present when codeVerdict is "sent". */
  subject?: string;
}
