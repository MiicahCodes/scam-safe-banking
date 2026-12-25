import type { CodeVerdict, LinkVerdict, MessageCheckResult, PhoneVerdict } from "@/types/messageCheck";
import { BANK_PHONE_NUMBER } from "@/lib/bank";
import { lookupCode } from "./codeLookup";
import { prisma } from "./db";
import { checkNumbers } from "./fccCalls";
import { checkLinks } from "./safeBrowsing";
import { findScamKeywords } from "./scamKeywords";
import { findLinks, findPhoneNumbers } from "./messageText";
import { combineLinkVerdicts, combinePhoneVerdicts } from "./verdicts";

// Harborlight's own number is never a scam signal; findPhoneNumbers returns 10 digits with the leading 1 dropped.
const BANK_DIGITS = BANK_PHONE_NUMBER.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");

export interface SavedCheck {
  id: string;
  codeVerdict: string;
  linkVerdict: string;
  phoneVerdict: string;
  sentMessage: { subject: string; sentAt: Date } | null;
}

export function toResult(check: SavedCheck): MessageCheckResult {
  const result: MessageCheckResult = {
    id: check.id,
    // The columns only ever hold values written by checkMessage.
    codeVerdict: check.codeVerdict as CodeVerdict,
    linkVerdict: check.linkVerdict as LinkVerdict,
    phoneVerdict: check.phoneVerdict as PhoneVerdict,
  };
  if (check.codeVerdict === "sent" && check.sentMessage) {
    result.sentAt = check.sentMessage.sentAt.toISOString();
    result.subject = check.sentMessage.subject;
  }
  return result;
}

export async function checkMessage(input: { code?: string; message: string }): Promise<MessageCheckResult> {
  // Only the finders see the message; everything after this uses the links and formatted numbers.
  const links = findLinks(input.message);
  const numbers = findPhoneNumbers(input.message).filter((number) => number !== BANK_DIGITS);
  const [lookup, linkOutcomes, phoneOutcomes] = await Promise.all([
    lookupCode(input.code),
    checkLinks(links),
    checkNumbers(numbers),
  ]);
  const saved = await prisma.messageCheck.create({
    data: {
      codeVerdict: lookup.codeVerdict,
      linkVerdict: combineLinkVerdicts(links.map((link) => linkOutcomes.get(link) ?? "could-not-check")),
      phoneVerdict: combinePhoneVerdicts(numbers.map((number) => phoneOutcomes.get(number) ?? "could-not-check")),
      sentMessageId: lookup.codeVerdict === "sent" ? lookup.sentMessageId : null,
    },
    include: { sentMessage: true },
  });
  // Only words from our own list leave the server, and they are not saved.
  return { ...toResult(saved), scamKeywords: findScamKeywords(input.message) };
}

export async function getMessageCheck(id: string): Promise<MessageCheckResult | null> {
  const saved = await prisma.messageCheck.findUnique({ where: { id }, include: { sentMessage: true } });
  return saved ? toResult(saved) : null;
}
