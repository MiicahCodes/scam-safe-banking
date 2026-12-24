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

/** One scam question's answer. `null` means not answered yet. */
export type Answer = "yes" | "no" | null;

/** Answers to the scam questions, by question id. A question with no entry is not answered yet. */
export type Answers = Record<string, Answer>;

export interface HoldDecision {
  outcome: "hold" | "proceed";
  reason: HoldReason;
}

/** Why the pause rule paused a payment. Copy for these lives in the UI, not here. */
export type PauseReason =
  | { kind: "new-payee-large-amount" }
  | { kind: "memo-keyword"; keyword: string };

export interface PauseDecision {
  decision: "pause" | "pass";
  /** Every reason that applies. Empty when the payment passes. */
  reasons: PauseReason[];
}
