import { prisma } from "@/server/db";
import { env } from "@/server/env";
import { MARGARET_ACCOUNT_ID } from "@/server/seed";
import type { AccountSummary } from "@/types/api";

const RECENT_PAYMENT_LIMIT = 5;

export async function getAccountSummary(): Promise<AccountSummary> {
  const account = await prisma.account.findUniqueOrThrow({
    where: { id: MARGARET_ACCOUNT_ID },
    select: {
      balanceCents: true,
      payees: { select: { id: true, name: true }, orderBy: { name: "asc" } },
      payments: {
        // Paused and cancelled payments are not shown on the Dashboard.
        where: { status: { in: ["sent", "held"] } },
        orderBy: { createdAt: "desc" },
        take: RECENT_PAYMENT_LIMIT,
        select: { id: true, payeeName: true, amountCents: true, createdAt: true, status: true },
      },
    },
  });

  return {
    // Stub: the real owner name arrives in the code step (PD-T4.2).
    ownerName: "",
    demoMode: env.DEMO_MODE,
    balanceCents: account.balanceCents,
    payees: account.payees,
    recentPayments: account.payments.map((p) => ({
      id: p.id,
      payee: p.payeeName,
      amountCents: p.amountCents,
      createdAt: p.createdAt.toISOString(),
      // The where clause above limits status to these two values.
      status: p.status === "held" ? "held" : "sent",
    })),
  };
}
