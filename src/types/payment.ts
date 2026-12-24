// Shared payment types. Defined once here and imported everywhere.

export interface CurrentPayment {
  /** Display name of the payee. */
  payee: string;
  /** Amount in integer cents. */
  amountCents: number;
  memo: string;
  isNewPayee: boolean;
}

export type PaymentStatus = "none" | "held" | "sent" | "cancelled";

export type HoldReason = "questions" | "suspicious-message" | null;

/** Why the pause rule paused a payment. Copy for these lives in the UI, not here. */
export type PauseReason =
  | { kind: "new-payee-large-amount" }
  | { kind: "memo-keyword"; keyword: string };

export interface PauseDecision {
  decision: "pause" | "pass";
  /** Every reason that applies. Empty when the payment passes. */
  reasons: PauseReason[];
}
