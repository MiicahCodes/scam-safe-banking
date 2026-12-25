// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;
let resetDemoData: (client: PrismaClient) => Promise<void>;

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  ({ resetDemoData } = await import("@/server/seed"));
});

beforeEach(async () => {
  // Start empty so each test shows what resetDemoData itself creates, not leftovers
  // from other test files.
  await prisma.payment.deleteMany();
  await prisma.payee.deleteMany();
  await prisma.account.deleteMany();
  await resetDemoData(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function snapshot() {
  const account = await prisma.account.findMany();
  const payees = await prisma.payee.findMany({ orderBy: { id: "asc" } });
  const payments = await prisma.payment.findMany({ orderBy: { createdAt: "desc" } });
  // Payment ids are generated, so they are left out of the comparison.
  return {
    account,
    payees,
    payments: payments.map((p) => [p.payeeName, p.amountCents, p.status, p.createdAt.toISOString()]),
  };
}

describe("resetDemoData", () => {
  it("SS-3.3: sets the balance to 1,245,000 cents", async () => {
    const account = await prisma.account.findFirstOrThrow();
    expect(account.balanceCents).toBe(1_245_000);
  });

  it("SS-3.4: creates the payees water-board, dr-patel and corner-deli", async () => {
    const payees = await prisma.payee.findMany({ orderBy: { id: "asc" } });
    expect(payees.map((p) => p.id)).toEqual(["corner-deli", "dr-patel", "water-board"]);
  });

  it("SS-3.5: creates three sent payments with the seeded amounts and dates", async () => {
    const payments = await prisma.payment.findMany({ orderBy: { createdAt: "desc" } });
    expect(
      payments.map((p) => [p.payeeName, p.amountCents, p.status, p.createdAt.toISOString().slice(0, 10)]),
    ).toEqual([
      ["Water Board", 8_900, "sent", "2026-12-10"],
      ["Dr. Patel", 15_000, "sent", "2026-12-05"],
      ["Corner Deli", 2_350, "sent", "2026-12-01"],
    ]);
  });

  it("SS-3.6: loading twice gives identical state", async () => {
    const first = await snapshot();
    expect(first.payments).toHaveLength(3);
    await resetDemoData(prisma);
    expect(await snapshot()).toEqual(first);
  });

  it("SS-12.2: a reset removes extra payments and payees and restores the seed", async () => {
    const account = await prisma.account.upsert({
      where: { id: "margaret" },
      update: {},
      create: { id: "margaret", ownerName: "Margaret Chen", balanceCents: 1_245_000 },
    });
    await prisma.payee.create({ data: { accountId: account.id, name: "Extra Payee" } });
    await prisma.payment.create({
      data: {
        accountId: account.id,
        payeeName: "Extra Payee",
        amountCents: 100,
        isNewPayee: true,
        status: "held",
        holdReason: "questions",
      },
    });
    await prisma.account.update({ where: { id: account.id }, data: { balanceCents: 5 } });

    await resetDemoData(prisma);

    expect(await prisma.payee.count()).toBe(3);
    expect(await prisma.payment.count()).toBe(3);
    expect((await prisma.account.findFirstOrThrow()).balanceCents).toBe(1_245_000);
  });
});
