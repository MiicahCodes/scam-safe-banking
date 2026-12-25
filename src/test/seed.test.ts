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
  // Children first: payments reference checks, and checks reference sent messages.
  await prisma.payment.deleteMany();
  await prisma.messageCheck.deleteMany();
  await prisma.apiCache.deleteMany();
  await prisma.sentMessage.deleteMany();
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
  const sentMessages = await prisma.sentMessage.findMany({ orderBy: { code: "asc" } });
  // Payment ids are generated, so they are left out of the comparison.
  return {
    account,
    payees,
    sentMessages: sentMessages.map((m) => [m.code, m.subject, m.sentAt.toISOString()]),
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

  it("CM-1.2: creates the two sent messages with their subjects and noon UTC dates", async () => {
    const messages = await prisma.sentMessage.findMany({ orderBy: { code: "asc" } });
    expect(messages.map((m) => [m.code, m.subject, m.sentAt.toISOString()])).toEqual([
      ["HBL-2026-0892", "Your statement is ready", "2026-11-01T12:00:00.000Z"],
      ["HBL-2026-0901", "Your automatic payment was processed", "2026-11-15T12:00:00.000Z"],
    ]);
  });

  it("CM-1.4: loading twice gives identical state including the sent-message log", async () => {
    const first = await snapshot();
    expect(first.sentMessages).toHaveLength(2);
    await resetDemoData(prisma);
    expect(await snapshot()).toEqual(first);
  });

  it("CM-1.3: CM-10.6: a reset removes a saved check, a cache row and a linked payment, and restores the log", async () => {
    // Upsert so the check can be saved whether or not the seed has created the log yet.
    const sent = await prisma.sentMessage.upsert({
      where: { code: "HBL-2026-0892" },
      update: {},
      create: { code: "HBL-2026-0892", subject: "Your statement is ready", sentAt: new Date("2026-11-01T12:00:00Z") },
    });
    const check = await prisma.messageCheck.create({
      data: {
        codeVerdict: "sent",
        linkVerdict: "no-links",
        phoneVerdict: "no-numbers",
        sentMessageId: sent.id,
      },
    });
    await prisma.apiCache.create({ data: { key: "a".repeat(64), kind: "link", verdict: "flagged" } });
    await prisma.payment.create({
      data: {
        accountId: "margaret",
        payeeName: "Extra Payee",
        amountCents: 100,
        isNewPayee: true,
        status: "held",
        holdReason: "suspicious_message",
        messageCheckId: check.id,
      },
    });

    await resetDemoData(prisma);

    expect(await prisma.messageCheck.count()).toBe(0);
    expect(await prisma.apiCache.count()).toBe(0);
    expect(await prisma.payment.count({ where: { messageCheckId: { not: null } } })).toBe(0);
    expect(await prisma.payment.count()).toBe(3);
    const codes = (await prisma.sentMessage.findMany({ orderBy: { code: "asc" } })).map((m) => m.code);
    expect(codes).toEqual(["HBL-2026-0892", "HBL-2026-0901"]);
  });
});
