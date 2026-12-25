import type { LinkVerdict, MessageCheckResult, PhoneVerdict } from "../types/messageCheck";
import type { ToneName } from "./colors";
import { isSuspiciousResult } from "./isSuspiciousResult";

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

/** The title and text of the confirm dialog on the held screen. */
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
  return LINK_FINDINGS[verdict]?.sentence ?? null;
}

/** The sentence about phone numbers, or null when the message had none. */
export function describePhoneVerdict(verdict: PhoneVerdict): string | null {
  return PHONE_FINDINGS[verdict]?.sentence ?? null;
}

export interface VerdictFinding {
  label: string;
  tone: ToneName;
  sentence: string;
}

// One table per signal: the badge label, icon and sentence for each verdict live here only.
export const LINK_FINDINGS: Record<LinkVerdict, VerdictFinding | null> = {
  flagged: {
    label: "Dangerous link found",
    tone: "danger",
    sentence: "The message contains a link that has been flagged as dangerous.",
  },
  "not-flagged": {
    label: "No dangerous links detected",
    tone: "info",
    sentence: "No dangerous links were detected. This does not mean the message is safe.",
  },
  "could-not-check": {
    label: "Links not checked",
    tone: "info",
    sentence: "Links could not be checked right now.",
  },
  "no-links": null,
};

export const PHONE_FINDINGS: Record<PhoneVerdict, VerdictFinding | null> = {
  reported: {
    label: "Number reported by others",
    tone: "neutral",
    sentence:
      "A phone number in this message has been reported by other people. The reports are not verified.",
  },
  "not-found": {
    label: "Number not found in reports",
    tone: "info",
    sentence:
      "A phone number in this message was not found in the FCC’s unwanted call reports. This does not mean it is safe.",
  },
  "could-not-check": {
    label: "Numbers not checked",
    tone: "info",
    sentence: "Phone numbers could not be checked right now.",
  },
  "no-numbers": null,
};

export interface ScamKeywordNote {
  kind: "payment" | "rushing";
  text: string;
}

// Patterns, not a second word list: the list itself lives only in server/scamKeywords.ts.
const PAYMENT_METHOD_WORDS = /^(gift card|crypto|bitcoin|itunes)$/;
const RUSHING_WORDS = /^(urgent|emergency)$/;

/** Calm reminders for scam words found in a message. Empty when none were found. */
export function describeScamKeywords(keywords: string[]): ScamKeywordNote[] {
  const notes: ScamKeywordNote[] = [];
  if (keywords.some((word) => PAYMENT_METHOD_WORDS.test(word))) {
    notes.push({ kind: "payment", text: "Harborlight will never ask you to pay with gift cards or crypto." });
  }
  if (keywords.some((word) => RUSHING_WORDS.test(word))) {
    notes.push({ kind: "rushing", text: "Harborlight will never rush you to act or to pay." });
  }
  return notes;
}

export interface CheckBanner {
  tone: ToneName;
  icon: "alert" | "cloud-off" | "file-search";
  title: string;
  text: string;
}

const BANNERS: Record<"danger" | "held" | "teal", CheckBanner> = {
  danger: {
    tone: "danger",
    icon: "alert",
    title: "This message shows warning signs",
    text: "Don't click links or call numbers in it.",
  },
  held: {
    tone: "held",
    icon: "cloud-off",
    title: "We couldn't finish every check",
    text: "Treat this message with care until you've talked to us.",
  },
  teal: {
    tone: "teal",
    icon: "file-search",
    title: "We found this code in our records",
    text: "That doesn't make the message safe on its own.",
  },
};

/** The banner at the top of a check result: suspicious first, then could-not-check, then sent. */
export function checkBanner(result: MessageCheckResult): CheckBanner | null {
  if (isSuspiciousResult(result)) return BANNERS.danger;
  if (result.linkVerdict === "could-not-check" || result.phoneVerdict === "could-not-check") {
    return BANNERS.held;
  }
  if (result.codeVerdict === "sent") return BANNERS.teal;
  return null;
}

export type FindingKind = "code" | "link" | "phone" | "note";

const CODE_TONES: Record<string, ToneName> = { sent: "sent", "no-record": "danger", "no-code": "danger" };

/** The Chip tone for one finding. For "note", the verdict is a word from the scam word list. */
export function findingTone(kind: FindingKind, verdict: string): ToneName {
  if (kind === "note") return "held";
  if (kind === "code") return CODE_TONES[verdict] ?? "neutral";
  const table: Record<string, VerdictFinding | null> = kind === "link" ? LINK_FINDINGS : PHONE_FINDINGS;
  return table[verdict]?.tone ?? "neutral";
}

/** The question and warning shown under "We sent this". A real code can be copied onto a fake message. */
export function describeSentMatchPrompt(): { question: string; warning: string } {
  return {
    question: "Does your message match this one?",
    warning: "Someone could copy a real reference code onto a different message.",
  };
}
