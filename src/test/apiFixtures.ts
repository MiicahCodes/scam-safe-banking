import type { ApiResult } from "../lib/api";
import type { AccountSummary, PaymentView } from "../types/api";

/** Builders for the results the mocked API client returns in screen and hook tests. */
export const UNREACHABLE = "We couldn't reach Harborlight. Please try again.";

export function ok<T>(data: T): ApiResult<T> {
  return { ok: true, data };
}

export function failed(message: string = UNREACHABLE): { ok: false; message: string } {
  return { ok: false, message };
}

export const ACCOUNT: AccountSummary = {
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
