// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";
import type { Answers } from "@/types/payment";
import type { MessageCheckResult } from "@/types/messageCheck";

let prisma: PrismaClient;
let getPayment: typeof import("@/server/payments").getPayment;
let submitAnswers: typeof import("@/server/payments").submitAnswers;

const UNKNOWN_ID = "c000000000000000000000000";
const SUSPICIOUS_CHECK: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "flagged", phoneVerdict: "no-numbers" };
const ALL_NO: Answers = {
  "contacted-first": "no",
  pressured: "no",
  secret: "no",
  "gift-cards-or-crypto": "no",
};
const FIRST_YES: Answers = { ...ALL_NO, "contacted-first": "yes" };

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  ({ getPayment, submitAnswers } = await import("@/server/payments"));
});

beforeEach(async () => {
  const { resetDemoData } = await import("@/server/seed");
  await resetDemoData(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function insertPaused(): Promise<string> {
  const payment = await prisma.payment.create({
    data: {
      accountId: "margaret",
      payeeName: "Someone New",
      amountCents: 60_000,
      memo: "",
      isNewPayee: true,
      status: "paused",
    },
  });
  return payment.id;
}

describe("storing the check with a held payment", () => {
  it("SS-14.3: stores the check sent with the answers on a held payment", async () => {
    const id = await insertPaused();
    const result = await submitAnswers(id, FIRST_YES, SUSPICIOUS_CHECK);
    expect(result.ok).toBe(true);
    const row = await prisma.payment.findUniqueOrThrow({ where: { id } });
    expect(row.status).toBe("held");
    expect(row.messageCheck).toEqual(SUSPICIOUS_CHECK);
  });

  it("SS-14.3: stores nothing when no check was sent", async () => {
    const id = await insertPaused();
    await submitAnswers(id, FIRST_YES, null);
    const row = await prisma.payment.findUniqueOrThrow({ where: { id } });
    expect(row.status).toBe("held");
    expect(row.messageCheck).toBeNull();
  });
});

describe("getPayment", () => {
  it("SS-14.1: returns the status, hold reason, and stored check of a held payment", async () => {
    const id = await insertPaused();
    await submitAnswers(id, ALL_NO, SUSPICIOUS_CHECK);
    const result = await getPayment(id);
    expect(result).toEqual({
      ok: true,
      value: {
        payment: {
          id,
          payee: "Someone New",
          amountCents: 60_000,
          memo: "",
          isNewPayee: true,
          status: "held",
          holdReason: "suspicious-message",
          messageCheck: SUSPICIOUS_CHECK,
        },
      },
    });
  });

  it("SS-14.1: returns a null check for a payment held on answers alone", async () => {
    const id = await insertPaused();
    await submitAnswers(id, FIRST_YES, null);
    const result = await getPayment(id);
    expect(result.ok && result.value.payment.status).toBe("held");
    expect(result.ok && result.value.payment.holdReason).toBe("questions");
    expect(result.ok && result.value.payment.messageCheck).toBeNull();
  });

  it("SS-14.2: gives not-found for an unknown id", async () => {
    expect(await getPayment(UNKNOWN_ID)).toEqual({ ok: false, error: "not-found" });
  });
});
