import type {
  LinkOutcome,
  LinkVerdict,
  PhoneOutcome,
  PhoneVerdict,
} from "../types/messageCheck";

// Stub: replaced in the code step (CM-T3.2).
export function combineLinkVerdicts(items: LinkOutcome[]): LinkVerdict {
  void items;
  return "not-flagged";
}

// Stub: replaced in the code step (CM-T3.2).
export function combinePhoneVerdicts(items: PhoneOutcome[]): PhoneVerdict {
  void items;
  return "not-found";
}

// Stub: replaced in the code step (CM-T3.2).
export function normalizeCode(code: string | undefined): string {
  void code;
  return "";
}
