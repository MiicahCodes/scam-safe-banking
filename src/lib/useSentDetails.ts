export interface SentDetails {
  /** The balance after the payment, or null when the account summary is not available. */
  balanceCents: number | null;
  /** The ISO time the payment was made, or null when it is not in the recent payments. */
  date: string | null;
}

/** Stub until the Sent screen is built: returns nothing without fetching. */
export function useSentDetails(paymentId: string | null): SentDetails {
  void paymentId;
  return { balanceCents: null, date: null };
}
