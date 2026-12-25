// createPayment is real. The other functions are stubs until task 5.3.
import { Prisma, type Payment } from "@prisma/client";
import { prisma } from "@/server/db";
import { pauseRule } from "@/server/pauseRule";
import type { Answers, HoldKind, PauseReason } from "@/types/payment";
import type { MessageCheckResult } from "@/types/messageCheck";

export type ServiceError = "not-found" | "wrong-status" | "insufficient-funds" | "unknown-payee" | "invalid-amount";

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

const MARGARET_ACCOUNT_ID = "margaret";

/** Thrown inside a transaction so the status change rolls back with the failed debit. */
class InsufficientFunds extends Error {}

function toView(payment: Payment): PaymentView {
  return {
    id: payment.id,
    payee: payment.payeeName,
    amountCents: payment.amountCents,
    memo: payment.memo,
    isNewPayee: payment.isNewPayee,
    status: payment.status,
    holdReason: payment.holdReason === "suspicious_message" ? "suspicious-message" : payment.holdReason,
  };
}

/**
 * The only code that moves money. Both updates are guarded, so two requests cannot
 * send the same payment and the balance cannot go below zero.
 */
export async function markSent(
  tx: Prisma.TransactionClient,
  id: string,
  allowedFrom: Payment["status"][],
): Promise<Result<{ payment: PaymentView }>> {
  const moved = await tx.payment.updateMany({
    where: { id, status: { in: allowedFrom } },
    data: { status: "sent", holdReason: null },
  });
  if (moved.count === 0) {
    const existing = await tx.payment.findUnique({ where: { id } });
    return { ok: false, error: existing ? "wrong-status" : "not-found" };
  }
  const payment = await tx.payment.findUniqueOrThrow({ where: { id } });
  const debited = await tx.account.updateMany({
    where: { id: payment.accountId, balanceCents: { gte: payment.amountCents } },
    data: { balanceCents: { decrement: payment.amountCents } },
  });
  if (debited.count === 0) throw new InsufficientFunds();
  if (payment.isNewPayee) {
    const saved = await tx.payee.findFirst({
      where: { accountId: payment.accountId, name: { equals: payment.payeeName, mode: "insensitive" } },
    });
    if (!saved) {
      await tx.payee.create({ data: { accountId: payment.accountId, name: payment.payeeName } });
    }
  }
  return { ok: true, value: { payment: toView(payment) } };
}

export async function createPayment(
  input: CreatePaymentInput,
): Promise<Result<{ payment: PaymentView; pauseReasons: PauseReason[] }>> {
  if (input.amountCents <= 0) return { ok: false, error: "invalid-amount" };
  const account = await prisma.account.findUniqueOrThrow({ where: { id: MARGARET_ACCOUNT_ID } });
  if (input.amountCents > account.balanceCents) return { ok: false, error: "insufficient-funds" };

  let payeeName: string;
  let isNewPayee: boolean;
  if (input.payeeId !== undefined) {
    const payee = await prisma.payee.findFirst({
      where: { id: input.payeeId, accountId: account.id },
    });
    if (!payee) return { ok: false, error: "unknown-payee" };
    payeeName = payee.name;
    isNewPayee = false;
  } else if (input.newPayeeName !== undefined) {
    // "Someone new" is always new, even when the name matches a saved payee.
    payeeName = input.newPayeeName;
    isNewPayee = true;
  } else {
    return { ok: false, error: "unknown-payee" };
  }

  const decision = pauseRule({ isNewPayee, amountCents: input.amountCents, memo: input.memo });
  try {
    return await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          accountId: account.id,
          payeeName,
          amountCents: input.amountCents,
          memo: input.memo,
          isNewPayee,
          status: "paused",
        },
      });
      if (decision.decision === "pause") {
        return { ok: true as const, value: { payment: toView(created), pauseReasons: decision.reasons } };
      }
      const sent = await markSent(tx, created.id, ["paused"]);
      if (!sent.ok) return sent;
      return { ok: true as const, value: { payment: sent.value.payment, pauseReasons: [] } };
    });
  } catch (error) {
    // A concurrent debit can drain the balance after the first check; the rollback leaves no row.
    if (error instanceof InsufficientFunds) return { ok: false, error: "insufficient-funds" };
    throw error;
  }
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
