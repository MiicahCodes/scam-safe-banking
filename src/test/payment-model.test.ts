// @vitest-environment node
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { PaymentStatus } from "@prisma/client";
import { useTestDatabase as pointAtTestDatabase } from "./db";

// Must run before "@/server/db" is imported so the client connects to the test database.
pointAtTestDatabase();
const { prisma } = await import("@/server/db");

const ACCOUNT_ID = "margaret";

async function createPayment(status: PaymentStatus = "paused") {
  return prisma.payment.create({
    data: {
      accountId: ACCOUNT_ID,
      payeeName: "Sam Rivera",
      amountCents: 60000,
      memo: "Garden work",
      isNewPayee: true,
      status,
    },
  });
}

describe("payment model", () => {
  beforeEach(async () => {
    await prisma.payment.deleteMany();
    await prisma.payee.deleteMany();
    await prisma.account.deleteMany();
    await prisma.account.create({
      data: { id: ACCOUNT_ID, ownerName: "Margaret Chen", balanceCents: 1245000 },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("SS-3.1: saves a payment with every field and reads it back", async () => {
    const saved = await prisma.payment.create({
      data: {
        accountId: ACCOUNT_ID,
        payeeName: "Sam Rivera",
        amountCents: 60000,
        memo: "Garden work",
        isNewPayee: true,
        status: "held",
        holdReason: "suspicious_message",
      },
    });
    const found = await prisma.payment.findUnique({ where: { id: saved.id } });
    expect(found).toEqual({
      id: saved.id,
      accountId: ACCOUNT_ID,
      payeeName: "Sam Rivera",
      amountCents: 60000,
      memo: "Garden work",
      isNewPayee: true,
      status: "held",
      holdReason: "suspicious_message",
      messageCheck: null,
      messageCheckId: null,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    });
    expect(found?.createdAt).toBeInstanceOf(Date);
  });

  it("SS-3.2: rejects a status outside the four allowed values", async () => {
    await expect(
      prisma.payment.create({
        data: {
          accountId: ACCOUNT_ID,
          payeeName: "Sam Rivera",
          amountCents: 100,
          isNewPayee: false,
          status: "refunded" as unknown as PaymentStatus,
        },
      }),
    ).rejects.toThrow();
    expect(await prisma.payment.count()).toBe(0);
  });

  it("SS-3.1: updates a payment's status and updatedAt changes", async () => {
    const saved = await createPayment("paused");
    await new Promise((resolve) => setTimeout(resolve, 20));
    const updated = await prisma.payment.update({
      where: { id: saved.id },
      data: { status: "cancelled" },
    });
    expect(updated.status).toBe("cancelled");
    expect(updated.updatedAt.getTime()).toBeGreaterThan(saved.updatedAt.getTime());
    expect(updated.createdAt).toEqual(saved.createdAt);
  });
});
