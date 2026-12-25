// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;
let createPayment: typeof import("@/server/payments").createPayment;

const SEEDED_BALANCE = 1_245_000;

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  ({ createPayment } = await import("@/server/payments"));
});

beforeEach(async () => {
  const { resetDemoData } = await import("@/server/seed");
  await resetDemoData(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function balance(): Promise<number> {
  const account = await prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
  return account.balanceCents;
}

// The seed creates three sent payments, so new rows are the ones beyond these.
async function savedPaymentCount(): Promise<number> {
  return prisma.payment.count();
}

const SEEDED_PAYMENT_COUNT = 3;

describe("createPayment", () => {
  it("SS-4.1: uses the saved payee's name and marks the payment as not new", async () => {
    const result = await createPayment({ payeeId: "dr-patel", amountCents: 1_000, memo: "" });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.payment.payee).toBe("Dr. Patel");
    expect(result.value.payment.isNewPayee).toBe(false);
  });

  it("SS-4.2: marks a payment as new when the name matches a saved payee in different case", async () => {
    const result = await createPayment({ newPayeeName: "water board", amountCents: 1_000, memo: "" });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.payment.isNewPayee).toBe(true);
  });

  it("SS-4.3: rejects an unknown payee id and saves nothing", async () => {
    const result = await createPayment({ payeeId: "no-such-payee", amountCents: 1_000, memo: "" });

    expect(result).toEqual({ ok: false, error: "unknown-payee" });
    expect(await savedPaymentCount()).toBe(SEEDED_PAYMENT_COUNT);
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  it("SS-4.5: sends a passing payment, lowers the balance and saves one row", async () => {
    const result = await createPayment({ payeeId: "corner-deli", amountCents: 2_500, memo: "Lunch" });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.payment.status).toBe("sent");
    expect(result.value.pauseReasons).toEqual([]);
    expect(await balance()).toBe(SEEDED_BALANCE - 2_500);
    expect(await savedPaymentCount()).toBe(SEEDED_PAYMENT_COUNT + 1);
  });

  it("SS-4.6: pauses a risky payment, leaves the balance and returns the pause reasons", async () => {
    const result = await createPayment({
      newPayeeName: "Alex Stone",
      amountCents: 50_000,
      memo: "urgent",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.payment.status).toBe("paused");
    expect(result.value.pauseReasons).toEqual([
      { kind: "new-payee-large-amount" },
      { kind: "memo-keyword", keyword: "urgent" },
    ]);
    expect(await balance()).toBe(SEEDED_BALANCE);
    expect(await savedPaymentCount()).toBe(SEEDED_PAYMENT_COUNT + 1);
  });

  it.each([0, -100])("SS-4.7: rejects an amount of %i and saves nothing", async (amountCents) => {
    const result = await createPayment({ payeeId: "water-board", amountCents, memo: "" });

    expect(result.ok).toBe(false);
    // The amount is the problem, not a missing payment or payee.
    if (!result.ok) expect(result.error).not.toBe("not-found");
    expect(await savedPaymentCount()).toBe(SEEDED_PAYMENT_COUNT);
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  it("SS-4.8: rejects an amount one cent over the balance and saves nothing", async () => {
    const result = await createPayment({
      payeeId: "water-board",
      amountCents: SEEDED_BALANCE + 1,
      memo: "",
    });

    expect(result).toEqual({ ok: false, error: "insufficient-funds" });
    expect(await savedPaymentCount()).toBe(SEEDED_PAYMENT_COUNT);
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  it("SS-4.8: succeeds when the amount equals the balance", async () => {
    const result = await createPayment({
      payeeId: "water-board",
      amountCents: SEEDED_BALANCE,
      memo: "",
    });

    expect(result.ok).toBe(true);
    expect(await balance()).toBe(0);
  });

  it("SS-6.2: adds a sent new payee to the saved payees", async () => {
    const result = await createPayment({ newPayeeName: "Sam Baker", amountCents: 1_000, memo: "" });

    expect(result.ok).toBe(true);
    const names = (await prisma.payee.findMany()).map((p) => p.name);
    expect(names).toContain("Sam Baker");
  });

  it("SS-6.2: does not add a payee twice when a saved payee has the same name in any case", async () => {
    const result = await createPayment({ newPayeeName: "WATER BOARD", amountCents: 1_000, memo: "" });

    expect(result.ok).toBe(true);
    const matches = (await prisma.payee.findMany()).filter(
      (p) => p.name.toLowerCase() === "water board",
    );
    expect(matches).toHaveLength(1);
  });
});
