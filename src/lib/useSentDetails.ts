import { useAccountSummary } from "./useAccountSummary";

export interface SentDetails {
  /** The balance after the payment, or null when the account summary is not available. */
  balanceCents: number | null;
  /** The ISO time the payment was made, or null when it is not in the recent payments. */
  date: string | null;
}

/** The balance and date for the Sent screen, read from the account summary. Formats nothing. */
export function useSentDetails(paymentId: string | null): SentDetails {
  const { summary } = useAccountSummary();
  if (!summary) return { balanceCents: null, date: null };
  const entry = paymentId ? summary.recentPayments.find((p) => p.id === paymentId) : undefined;
  return { balanceCents: summary.balanceCents, date: entry?.createdAt ?? null };
}
