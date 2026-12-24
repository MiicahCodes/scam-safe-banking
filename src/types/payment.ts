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

export interface PauseRuleInput {
  payeeId: string;
  amountCents: number;
  memo: string;
  isNewPayee: boolean;
}
