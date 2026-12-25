import type { ApiResult } from "../lib/api";
import type { AccountSummary, PaymentView } from "../types/api";
import type { MessageCheckResult } from "../types/messageCheck";

/** Builders for the results the mocked API client returns in screen and hook tests. */
export const UNREACHABLE = "We couldn't reach Harborlight. Please try again.";

export function ok<T>(data: T): ApiResult<T> {
  return { ok: true, data };
}

export function failed(message: string = UNREACHABLE): { ok: false; message: string } {
  return { ok: false, message };
}

export const ACCOUNT: AccountSummary = {
  ownerName: "Margaret Chen",
  balanceCents: 1_245_000,
  payees: [
    { id: "water-board", name: "Water Board" },
    { id: "dr-patel", name: "Dr. Patel" },
    { id: "corner-deli", name: "Corner Deli" },
  ],
  recentPayments: [],
  demoMode: true,
};

export function paymentView(overrides: Partial<PaymentView> = {}): PaymentView {
  return {
    id: "pay-1",
    payee: "Alex Rivera",
    amountCents: 60_000,
    memo: "",
    isNewPayee: true,
    status: "sent",
    holdReason: null,
    messageCheck: null,
    ...overrides,
  };
}

export const BAD_URL = "http://harborlight-secure.phishingsite.example/verify";
export const SENT_AT = "2026-11-01T12:00:00.000Z";

/** A saved check as the server returns it. Defaults to a clean message we sent. */
export function checkResult(overrides: Partial<MessageCheckResult> = {}): MessageCheckResult {
  return {
    id: "check-1",
    codeVerdict: "sent",
    linkVerdict: "no-links",
    phoneVerdict: "no-numbers",
    sentAt: SENT_AT,
    subject: "Your statement is ready",
    ...overrides,
  };
}

/** What the mocked check endpoint answers for a code and text, standing in for the server. */
export function answerCheck(code: string, message: string): ApiResult<{ check: MessageCheckResult }> {
  const linkVerdict = message.includes(BAD_URL) ? "flagged" : "not-flagged";
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return ok({ check: checkResult({ codeVerdict: "no-code", linkVerdict, sentAt: undefined, subject: undefined }) });
  }
  if (normalized !== "HBL-2026-0892") {
    return ok({ check: checkResult({ codeVerdict: "no-record", linkVerdict, sentAt: undefined, subject: undefined }) });
  }
  return ok({ check: checkResult({ linkVerdict }) });
}
