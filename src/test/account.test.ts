// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PaymentStatus, PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;
let getAccountSummary: typeof import("@/server/account").getAccountSummary;
let resetDemoData: (client: PrismaClient) => Promise<void>;

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  ({ getAccountSummary } = await import("@/server/account"));
  ({ resetDemoData } = await import("@/server/seed"));
});

beforeEach(async () => {
  await resetDemoData(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function addPayment(payeeName: string, status: PaymentStatus, createdAt: string) {
  await prisma.payment.create({
    data: {
      accountId: "margaret",
      payeeName,
      amountCents: 1_000,
      isNewPayee: true,
      status,
      holdReason: status === "held" ? "questions" : null,
      createdAt: new Date(createdAt),
    },
  });
}

describe("getAccountSummary", () => {
  it("SS-8.1: returns the balance, the saved payees and the recent payments after a seed", async () => {
    const summary = await getAccountSummary();
    expect(summary.balanceCents).toBe(1_245_000);
    expect(summary.payees.map((p) => p.id).sort()).toEqual(["corner-deli", "dr-patel", "water-board"]);
    expect(summary.payees.find((p) => p.id === "dr-patel")?.name).toBe("Dr. Patel");
    expect(summary.recentPayments.map((p) => [p.payee, p.amountCents, p.status])).toEqual([
      ["Water Board", 8_900, "sent"],
      ["Dr. Patel", 15_000, "sent"],
      ["Corner Deli", 2_350, "sent"],
    ]);
  });

  it("SS-8.2: each recent payment has exactly id, payee, amountCents, createdAt and status", async () => {
    const summary = await getAccountSummary();
    expect(summary.recentPayments.length).toBeGreaterThan(0);
    for (const payment of summary.recentPayments) {
      expect(Object.keys(payment).sort()).toEqual(["amountCents", "createdAt", "id", "payee", "status"]);
      expect(typeof payment.id).toBe("string");
      expect(new Date(payment.createdAt).toISOString()).toBe(payment.createdAt);
    }
  });

  it("SS-8.3: shows only sent and held payments, newest first, at most five", async () => {
    await addPayment("Paused One", "paused", "2026-12-20T12:00:00Z");
    await addPayment("Cancelled One", "cancelled", "2026-12-19T12:00:00Z");
    await addPayment("Held One", "held", "2026-12-18T12:00:00Z");
    await addPayment("Sent One", "sent", "2026-12-17T12:00:00Z");

    const summary = await getAccountSummary();

    expect(summary.recentPayments.map((p) => p.payee)).toEqual([
      "Held One",
      "Sent One",
      "Water Board",
      "Dr. Patel",
      "Corner Deli",
    ]);
    expect(summary.recentPayments.map((p) => p.status)).toEqual(["held", "sent", "sent", "sent", "sent"]);
  });
});
