// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { HoldReason, PaymentStatus, PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";
import type { Answers } from "@/types/payment";
import type { MessageCheckResult } from "@/types/messageCheck";

let prisma: PrismaClient;
let submitAnswers: typeof import("@/server/payments").submitAnswers;
let releasePayment: typeof import("@/server/payments").releasePayment;
let cancelPayment: typeof import("@/server/payments").cancelPayment;

const SEEDED_BALANCE = 1_245_000;
const AMOUNT = 60_000;

const ALL_NO: Answers = {
  "contacted-first": "no",
  pressured: "no",
  secret: "no",
  "gift-cards-or-crypto": "no",
};

const SUSPICIOUS_CHECK: MessageCheckResult = { codeVerdict: "no-record", linkVerdict: "not-flagged" };

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  ({ submitAnswers, releasePayment, cancelPayment } = await import("@/server/payments"));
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

async function insertPayment(
  status: PaymentStatus,
  holdReason: HoldReason | null = null,
  amountCents = AMOUNT,
): Promise<string> {
  const payment = await prisma.payment.create({
    data: {
      accountId: "margaret",
      payeeName: "Someone New",
      amountCents,
      memo: "",
      isNewPayee: true,
      status,
      holdReason,
    },
  });
  return payment.id;
}

async function stored(id: string) {
  return prisma.payment.findUniqueOrThrow({ where: { id } });
}

describe("submitAnswers", () => {
  it("SS-5.2: sends and debits when there are no warning signs", async () => {
    const id = await insertPayment("paused");

    const result = await submitAnswers(id, ALL_NO, null);

    expect(result.ok).toBe(true);
    expect((await stored(id)).status).toBe("sent");
    expect(await balance()).toBe(SEEDED_BALANCE - AMOUNT);
  });

  it("SS-5.3: holds with reason questions when an answer is yes, balance unchanged", async () => {
    const id = await insertPayment("paused");

    const result = await submitAnswers(id, { ...ALL_NO, secret: "yes" }, null);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.payment.holdReason).toBe("questions");
    const row = await stored(id);
    expect(row.status).toBe("held");
    expect(row.holdReason).toBe("questions");
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  it("SS-5.3: holds with reason suspicious-message when the check is suspicious, balance unchanged", async () => {
    const id = await insertPayment("paused");

    const result = await submitAnswers(id, ALL_NO, SUSPICIOUS_CHECK);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.payment.holdReason).toBe("suspicious-message");
    const row = await stored(id);
    expect(row.status).toBe("held");
    expect(row.holdReason).toBe("suspicious-message");
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  describe("SS-5.4: rejects bad answers and leaves the payment unchanged", () => {
    const missingOne: Answers = { ...ALL_NO };
    delete missingOne.secret;
    const cases: Array<[string, unknown]> = [
      ["a missing question", missingOne],
      ["an unknown question", { ...ALL_NO, "made-up": "no" }],
      ["a value that is not yes or no", { ...ALL_NO, secret: "maybe" }],
      ["a null answer", { ...ALL_NO, secret: null }],
    ];

    it.each(cases)("SS-5.4: %s", async (_name, answers) => {
      const id = await insertPayment("paused");

      const result = await submitAnswers(id, answers as Answers, null);

      // The payment exists and is paused, so the rejection must not be a not-found or wrong-status error.
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).not.toBe("not-found");
        expect(result.error).not.toBe("wrong-status");
      }
      const row = await stored(id);
      expect(row.status).toBe("paused");
      expect(row.holdReason).toBeNull();
      expect(await balance()).toBe(SEEDED_BALANCE);
    });
  });

  it.each<[PaymentStatus, HoldReason | null]>([
    ["held", "questions"],
    ["sent", null],
    ["cancelled", null],
  ])("SS-5.5: rejects answers for a %s payment", async (status, holdReason) => {
    const id = await insertPayment(status, holdReason);

    const result = await submitAnswers(id, ALL_NO, null);

    expect(result).toEqual({ ok: false, error: "wrong-status" });
    const row = await stored(id);
    expect(row.status).toBe(status);
    expect(row.holdReason).toBe(holdReason);
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  it("SS-7.5: gives not-found for an id that does not exist", async () => {
    expect(await submitAnswers("no-such-id", ALL_NO, null)).toEqual({ ok: false, error: "not-found" });
  });
});

describe("releasePayment", () => {
  it("SS-7.1: sends, debits, and clears the hold reason", async () => {
    const id = await insertPayment("held", "questions");

    const result = await releasePayment(id);

    expect(result.ok).toBe(true);
    const row = await stored(id);
    expect(row.status).toBe("sent");
    expect(row.holdReason).toBeNull();
    expect(await balance()).toBe(SEEDED_BALANCE - AMOUNT);
  });

  it("SS-6.3: leaves a held payment held when it no longer fits the balance", async () => {
    const id = await insertPayment("held", "questions");
    await prisma.account.update({ where: { id: "margaret" }, data: { balanceCents: AMOUNT - 1 } });

    const result = await releasePayment(id);

    expect(result).toEqual({ ok: false, error: "insufficient-funds" });
    const row = await stored(id);
    expect(row.status).toBe("held");
    expect(row.holdReason).toBe("questions");
    expect(await balance()).toBe(AMOUNT - 1);
  });

  it("SS-6.4: debits once when two releases run at the same time", async () => {
    const id = await insertPayment("held", "questions");

    const results = await Promise.all([releasePayment(id), releasePayment(id)]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await balance()).toBe(SEEDED_BALANCE - AMOUNT);
    expect((await stored(id)).status).toBe("sent");
  });

  it.each<PaymentStatus>(["paused", "sent", "cancelled"])(
    "SS-7.3: refuses to release a %s payment",
    async (status) => {
      const id = await insertPayment(status);

      const result = await releasePayment(id);

      expect(result).toEqual({ ok: false, error: "wrong-status" });
      expect((await stored(id)).status).toBe(status);
      expect(await balance()).toBe(SEEDED_BALANCE);
    },
  );

  it("SS-7.5: gives not-found for an id that does not exist", async () => {
    expect(await releasePayment("no-such-id")).toEqual({ ok: false, error: "not-found" });
  });
});

describe("cancelPayment", () => {
  it.each<[PaymentStatus, HoldReason | null]>([
    ["paused", null],
    ["held", "questions"],
  ])("SS-7.2: cancels a %s payment without moving money", async (status, holdReason) => {
    const id = await insertPayment(status, holdReason);
    const payeesBefore = await prisma.payee.count();

    const result = await cancelPayment(id);

    expect(result.ok).toBe(true);
    expect((await stored(id)).status).toBe("cancelled");
    expect(await balance()).toBe(SEEDED_BALANCE);
    expect(await prisma.payee.count()).toBe(payeesBefore);
  });

  it.each<PaymentStatus>(["sent", "cancelled"])("SS-7.4: refuses to cancel a %s payment", async (status) => {
    const id = await insertPayment(status);

    const result = await cancelPayment(id);

    expect(result).toEqual({ ok: false, error: "wrong-status" });
    expect((await stored(id)).status).toBe(status);
    expect(await balance()).toBe(SEEDED_BALANCE);
  });

  it("SS-7.5: gives not-found for an id that does not exist", async () => {
    expect(await cancelPayment("no-such-id")).toEqual({ ok: false, error: "not-found" });
  });
});
