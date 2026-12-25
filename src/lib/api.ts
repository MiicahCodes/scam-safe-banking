import type { AccountSummary, PaymentView } from "@/types/api";
import type { MessageCheckResult } from "@/types/messageCheck";
import type { Answers, PauseReason } from "@/types/payment";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

export interface CreatePaymentBody {
  /** Exactly one of payeeId and newPayeeName is given. */
  payeeId?: string;
  newPayeeName?: string;
  amountCents: number;
  memo: string;
}

const NOT_IMPLEMENTED = { ok: false, message: "not implemented" } as const;

// Stub: the real client is written in the code step (task 9.2).
export async function getAccount(): Promise<ApiResult<AccountSummary>> {
  return NOT_IMPLEMENTED;
}

export async function createPayment(
  body: CreatePaymentBody,
): Promise<ApiResult<{ payment: PaymentView; pauseReasons: PauseReason[] }>> {
  void body;
  return NOT_IMPLEMENTED;
}

export async function submitAnswers(
  id: string,
  answers: Answers,
  messageCheck: MessageCheckResult | null,
): Promise<ApiResult<{ payment: PaymentView }>> {
  void id;
  void answers;
  void messageCheck;
  return NOT_IMPLEMENTED;
}

export async function releasePayment(id: string): Promise<ApiResult<{ payment: PaymentView }>> {
  void id;
  return NOT_IMPLEMENTED;
}

export async function cancelPayment(id: string): Promise<ApiResult<{ payment: PaymentView }>> {
  void id;
  return NOT_IMPLEMENTED;
}

export async function resetDemo(): Promise<ApiResult<{ reset: true }>> {
  return NOT_IMPLEMENTED;
}
