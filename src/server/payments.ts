import type { Payment, Prisma } from "@prisma/client";
import { prisma } from "@/server/db";
import { holdDecision } from "@/server/holdDecision";
import { fromDbHoldReason, toDbHoldReason } from "@/server/holdReasonMapping";
import { pauseRule } from "@/server/pauseRule";
import { getMessageCheck, toResult, type SavedCheck } from "@/server/messageCheck";
import { MARGARET_ACCOUNT_ID } from "@/server/seed";
import { CONTACTED_FIRST_QUESTION_ID, QUESTIONS } from "@/lib/questions";
import type { PaymentView } from "@/types/api";
import type { Answers, PauseReason } from "@/types/payment";

export type ServiceError = "not-found" | "wrong-status" | "insufficient-funds" | "unknown-payee" | "invalid-amount" | "invalid-answers" | "unknown-check";

export type Result<T> = { ok: true; value: T } | { ok: false; error: ServiceError };

export interface CreatePaymentInput {
  /** Exactly one of payeeId and newPayeeName is given. */
  payeeId?: string;
  newPayeeName?: string;
  amountCents: number;
  memo: string;
}


/** Thrown inside a transaction so the status change rolls back with the failed debit. */
class InsufficientFunds extends Error {}

/** Every query that feeds toView loads the saved check with it. */
const WITH_CHECK = { check: { include: { sentMessage: true } } } satisfies Prisma.PaymentInclude;
type PaymentWithCheck = Prisma.PaymentGetPayload<{ include: typeof WITH_CHECK }>;

function toView(payment: PaymentWithCheck): PaymentView {
  return {
    id: payment.id,
    payee: payment.payeeName,
    amountCents: payment.amountCents,
    memo: payment.memo,
    isNewPayee: payment.isNewPayee,
    status: payment.status,
    holdReason: fromDbHoldReason(payment.holdReason),
    messageCheck: payment.check ? toResult(payment.check as SavedCheck) : null,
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
  const payment = await tx.payment.findUniqueOrThrow({ where: { id }, include: WITH_CHECK });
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
        include: WITH_CHECK,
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

/** The service is the trust boundary for answers, so it checks them even though routes validate too. */
function hasValidAnswers(answers: Answers): boolean {
  const keys = Object.keys(answers);
  return (
    keys.length === QUESTIONS.length &&
    QUESTIONS.every((question) => answers[question.id] === "yes" || answers[question.id] === "no")
  );
}

async function sendInTransaction(
  id: string,
  allowedFrom: Payment["status"][],
): Promise<Result<{ payment: PaymentView }>> {
  try {
    return await prisma.$transaction((tx) => markSent(tx, id, allowedFrom));
  } catch (error) {
    // The rollback leaves the payment in its old status, so a held payment stays held.
    if (error instanceof InsufficientFunds) return { ok: false, error: "insufficient-funds" };
    throw error;
  }
}

/** Called after a guarded update changed nothing: the payment is either missing or in the wrong status. */
async function explainNoChange(id: string): Promise<Result<never>> {
  const existing = await prisma.payment.findUnique({ where: { id } });
  return { ok: false, error: existing ? "wrong-status" : "not-found" };
}

export async function submitAnswers(
  id: string,
  answers: Answers,
  messageCheckId: string | null,
): Promise<Result<{ payment: PaymentView }>> {
  if (!hasValidAnswers(answers)) return { ok: false, error: "invalid-answers" };

  let messageCheck = null;
  if (messageCheckId) {
    messageCheck = await getMessageCheck(messageCheckId);
    if (!messageCheck) return { ok: false, error: "unknown-check" };
    // The check only matters when she says someone contacted her first.
    if (answers[CONTACTED_FIRST_QUESTION_ID] !== "yes") messageCheck = null;
  }
  const decision = holdDecision(answers, messageCheck);
  if (decision.outcome === "proceed") return sendInTransaction(id, ["paused"]);

  const moved = await prisma.payment.updateMany({
    where: { id, status: "paused" },
    data: {
      status: "held",
      holdReason: toDbHoldReason(decision.reason),
      messageCheckId: messageCheck ? messageCheck.id : null,
    },
  });
  if (moved.count === 0) return explainNoChange(id);
  const payment = await prisma.payment.findUniqueOrThrow({ where: { id }, include: WITH_CHECK });
  return { ok: true, value: { payment: toView(payment) } };
}

export async function getPayment(id: string): Promise<Result<{ payment: PaymentView }>> {
  const payment = await prisma.payment.findUnique({ where: { id }, include: WITH_CHECK });
  if (!payment) return { ok: false, error: "not-found" };
  return { ok: true, value: { payment: toView(payment) } };
}
export async function releasePayment(id: string): Promise<Result<{ payment: PaymentView }>> {
  return sendInTransaction(id, ["held"]);
}

export async function cancelPayment(id: string): Promise<Result<{ payment: PaymentView }>> {
  const moved = await prisma.payment.updateMany({
    where: { id, status: { in: ["paused", "held"] } },
    data: { status: "cancelled", holdReason: null },
  });
  if (moved.count === 0) return explainNoChange(id);
  const payment = await prisma.payment.findUniqueOrThrow({ where: { id }, include: WITH_CHECK });
  return { ok: true, value: { payment: toView(payment) } };
}
