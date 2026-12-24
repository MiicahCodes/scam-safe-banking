// Pure validation function for the Send money form.
// Returns the first validation error found, or null if the input is valid.
// Called by the /send page before invoking the pause rule.
//
// All amounts are in integer cents. The UI converts the user's dollar input
// before calling this function.

export interface PaymentValidationError {
  field: "payee" | "amount";
  message: string;
}

export interface ValidatePaymentInput {
  payee: string;
  amountCents: number;
  balanceCents: number;
}

/**
 * Validates a payment before it is submitted.
 * Checks are ordered: payee first, then amount.
 *
 * Returns a PaymentValidationError describing the first problem, or null
 * when the input is valid.
 */
export function validatePayment({
  payee,
  amountCents,
  balanceCents,
}: ValidatePaymentInput): PaymentValidationError | null {
  if (!payee || payee.trim() === "") {
    return { field: "payee", message: "Please choose who you're paying." };
  }

  if (Number.isNaN(amountCents)) {
    return { field: "amount", message: "Please enter a valid amount." };
  }

  if (amountCents <= 0) {
    return { field: "amount", message: "Please enter an amount greater than zero." };
  }

  if (amountCents > balanceCents) {
    return {
      field: "amount",
      message: "You don't have enough in your account for this payment.",
    };
  }

  return null;
}
