import type {
  LinkOutcome,
  LinkVerdict,
  PhoneOutcome,
  PhoneVerdict,
} from "../types/messageCheck";

export function combineLinkVerdicts(items: LinkOutcome[]): LinkVerdict {
  if (items.length === 0) return "no-links";
  if (items.includes("flagged")) return "flagged";
  if (items.includes("could-not-check")) return "could-not-check";
  return "not-flagged";
}

export function combinePhoneVerdicts(items: PhoneOutcome[]): PhoneVerdict {
  if (items.length === 0) return "no-numbers";
  if (items.includes("reported")) return "reported";
  if (items.includes("could-not-check")) return "could-not-check";
  return "not-found";
}

export function normalizeCode(code: string | undefined): string {
  return (code ?? "").trim().toUpperCase();
}
