// STUB: signatures only, so the tests compile. The real service replaces these in the code step.
import type { Answers, HoldKind, PauseReason } from "@/types/payment";
import type { MessageCheckResult } from "@/types/messageCheck";

export type ServiceError = "not-found" | "wrong-status" | "insufficient-funds" | "unknown-payee";

export type Result<T> = { ok: true; value: T } | { ok: false; error: ServiceError };

export interface PaymentView {
  id: string;
  payee: string;
  amountCents: number;
  memo: string;
  isNewPayee: boolean;
  status: "paused" | "held" | "sent" | "cancelled";
  holdReason: HoldKind | null;
}

export interface CreatePaymentInput {
  /** Exactly one of payeeId and newPayeeName is given. */
  payeeId?: string;
  newPayeeName?: string;
  amountCents: number;
  memo: string;
}

export async function createPayment(
  input: CreatePaymentInput,
): Promise<Result<{ payment: PaymentView; pauseReasons: PauseReason[] }>> {
  void input;
  return { ok: false, error: "not-found" };
}

export async function submitAnswers(
  id: string,
  answers: Answers,
  messageCheck: MessageCheckResult | null,
): Promise<Result<{ payment: PaymentView }>> {
  void id;
  void answers;
  void messageCheck;
  return { ok: false, error: "not-found" };
}

export async function releasePayment(id: string): Promise<Result<{ payment: PaymentView }>> {
  void id;
  return { ok: false, error: "not-found" };
}

export async function cancelPayment(id: string): Promise<Result<{ payment: PaymentView }>> {
  void id;
  return { ok: false, error: "not-found" };
}
