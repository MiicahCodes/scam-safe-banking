import type { PrismaClient } from "@prisma/client";

export const MARGARET_ACCOUNT_ID = "margaret";

// Noon UTC keeps the calendar date the same in every timezone the demo might run in.
const SEED_PAYEES = [
  { id: "water-board", name: "Water Board", amountCents: 8_900, sentAt: "2026-12-10T12:00:00Z" },
  { id: "dr-patel", name: "Dr. Patel", amountCents: 15_000, sentAt: "2026-12-05T12:00:00Z" },
  { id: "corner-deli", name: "Corner Deli", amountCents: 2_350, sentAt: "2026-12-01T12:00:00Z" },
];

const SEED_SENT_MESSAGES = [
  { code: "HBL-2026-0892", subject: "Your statement is ready", sentAt: new Date("2026-11-01T12:00:00Z") },
  { code: "HBL-2026-0901", subject: "Your automatic payment was processed", sentAt: new Date("2026-11-15T12:00:00Z") },
];

// Resets the demo account to its starting state. One transaction, so a failure
// part-way never leaves the demo half-reset.
export async function resetDemoData(client: PrismaClient): Promise<void> {
  await client.$transaction(async (tx) => {
    await tx.payment.deleteMany();
    // Payments reference MessageCheck, which references SentMessage, so delete in that order.
    await tx.messageCheck.deleteMany();
    await tx.apiCache.deleteMany();
    await tx.sentMessage.deleteMany();
    await tx.payee.deleteMany();
    const account = {
      ownerName: "Margaret Chen",
      balanceCents: 1_245_000,
    };
    await tx.account.upsert({
      where: { id: MARGARET_ACCOUNT_ID },
      update: account,
      create: { id: MARGARET_ACCOUNT_ID, ...account },
    });
    await tx.payee.createMany({
      data: SEED_PAYEES.map((p) => ({
        id: p.id,
        accountId: MARGARET_ACCOUNT_ID,
        name: p.name,
        createdAt: new Date(p.sentAt),
      })),
    });
    await tx.sentMessage.createMany({ data: SEED_SENT_MESSAGES });
    await tx.payment.createMany({
      data: SEED_PAYEES.map((p) => ({
        accountId: MARGARET_ACCOUNT_ID,
        payeeName: p.name,
        amountCents: p.amountCents,
        memo: "",
        isNewPayee: false,
        status: "sent" as const,
        createdAt: new Date(p.sentAt),
      })),
    });
  });
}
