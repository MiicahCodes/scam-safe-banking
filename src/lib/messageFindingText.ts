import type { LinkVerdict, MessageCheckResult, PhoneVerdict } from "../types/messageCheck";

// Plain-language text for what a message check found. "We have no record" is only true when the
// code is not in our log, so each finding has its own wording. Calm and direct, no alarm words.

const NO_RECORD = "You checked a message and we have no record of sending it.";
const NO_CODE =
  "You checked a message that has no reference code. Real Harborlight messages always include one.";
const FLAGGED_LINK = "The message you checked has a link that was flagged as dangerous.";

/** The lines the held screen shows under "Your payment has been paused". */
export function describeHoldFindings(result: MessageCheckResult | null): string[] {
  // A held payment with no stored result keeps the original wording.
  if (!result) return [NO_RECORD];

  const lines: string[] = [];
  if (result.codeVerdict === "no-record") lines.push(NO_RECORD);
  if (result.codeVerdict === "no-code") lines.push(NO_CODE);
  if (result.linkVerdict === "flagged") lines.push(FLAGGED_LINK);
  return lines;
}

const SCAM_WARNING = "If someone is asking you to make this payment, it may be a scam.";

/** The title and text of the alert on the confirm-release screen. */
export function describeConfirmFinding(result: MessageCheckResult | null): {
  title: string;
  text: string;
} {
  if (!result || result.codeVerdict === "no-record") {
    const linkNote = result?.linkVerdict === "flagged" ? " It also has a link that was flagged as dangerous." : "";
    return {
      title: "We have no record of that message",
      text: `The message you checked does not match anything we sent you.${linkNote} ${SCAM_WARNING}`,
    };
  }

  if (result.codeVerdict === "no-code") {
    const linkNote = result.linkVerdict === "flagged" ? " It also has a link that was flagged as dangerous." : "";
    return {
      title: "That message has no reference code",
      text: `Real Harborlight messages always include a reference code, and the message you checked has none.${linkNote} ${SCAM_WARNING}`,
    };
  }

  return {
    title: "That message has a dangerous link",
    text: `The message you checked has a link that was flagged as dangerous. ${SCAM_WARNING}`,
  };
}

/** The sentence about links, or null when the message had none. */
export function describeLinkVerdict(verdict: LinkVerdict): string | null {
  switch (verdict) {
    case "flagged":
      return "The message contains a link that has been flagged as dangerous.";
    case "not-flagged":
      return "No dangerous links were detected. This does not mean the message is safe.";
    case "could-not-check":
      return "Links could not be checked right now.";
    case "no-links":
      return null;
  }
}

/** The sentence about phone numbers, or null when the message had none. */
export function describePhoneVerdict(verdict: PhoneVerdict): string | null {
  switch (verdict) {
    case "reported":
      return "A phone number in this message has been reported by other people. The reports are not verified.";
    case "not-found":
      return "A phone number in this message was not found in the FCC’s unwanted call reports. This does not mean it is safe.";
    case "could-not-check":
      return "Phone numbers could not be checked right now.";
    case "no-numbers":
      return null;
  }
}

export type FindingIcon = "alert" | "info";

export interface VerdictFinding {
  label: string;
  icon: FindingIcon;
  sentence: string;
}

// Stubs: the real tables arrive with CM-T19.2.
export const LINK_FINDINGS: Record<LinkVerdict, VerdictFinding | null> = {
  flagged: null,
  "not-flagged": null,
  "could-not-check": null,
  "no-links": null,
};

export const PHONE_FINDINGS: Record<PhoneVerdict, VerdictFinding | null> = {
  reported: null,
  "not-found": null,
  "could-not-check": null,
  "no-numbers": null,
};
