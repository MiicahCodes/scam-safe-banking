// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;
let accountRoute: typeof import("@/app/api/account/route");
let paymentsRoute: typeof import("@/app/api/payments/route");
let paymentRoute: typeof import("@/app/api/payments/[id]/route");
let answersRoute: typeof import("@/app/api/payments/[id]/answers/route");
let releaseRoute: typeof import("@/app/api/payments/[id]/release/route");
let cancelRoute: typeof import("@/app/api/payments/[id]/cancel/route");
let resetRoute: typeof import("@/app/api/demo/reset/route");

const GENERIC_INVALID = "Something in that request wasn't right. Please check it and try again.";
const ALL_NO = { "contacted-first": "no", pressured: "no", secret: "no", "gift-cards-or-crypto": "no" };
const ALL_NO_EXCEPT_FIRST = { ...ALL_NO, "contacted-first": "yes" };
const UNKNOWN_ID = "c000000000000000000000000";

beforeAll(async () => {
  useTestDatabase();
  // The reset route is only available in demo mode. Reload modules so the flag is read fresh.
  vi.stubEnv("DEMO_MODE", "true");
  vi.resetModules();
  ({ prisma } = await import("@/server/db"));
  accountRoute = await import("@/app/api/account/route");
  paymentsRoute = await import("@/app/api/payments/route");
  paymentRoute = await import("@/app/api/payments/[id]/route");
  answersRoute = await import("@/app/api/payments/[id]/answers/route");
  releaseRoute = await import("@/app/api/payments/[id]/release/route");
  cancelRoute = await import("@/app/api/payments/[id]/cancel/route");
  resetRoute = await import("@/app/api/demo/reset/route");
});

beforeEach(async () => {
  const { resetDemoData } = await import("@/server/seed");
  await resetDemoData(prisma);
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await prisma.$disconnect();
});

function post(body?: unknown, raw?: string): Request {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
}

function withId(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

const newPayment = (overrides: Record<string, unknown> = {}) => ({
  newPayeeName: "Someone New",
  amountCents: 60_000,
  memo: "",
  ...overrides,
});

interface CreateBody {
  payment: { id: string };
  pauseReasons: unknown;
  error: unknown;
}

async function create(body: unknown): Promise<{ status: number; json: CreateBody }> {
  const res = await paymentsRoute.POST(post(body));
  // The body is read as the union of the success and error shapes; tests assert which fields exist.
  return { status: res.status, json: (await res.json()) as CreateBody };
}

async function expectInvalid(body: unknown, raw?: string) {
  const res = await paymentsRoute.POST(post(body, raw));
  expect(res.status).toBe(400);
  const json = await res.json();
  expect(json).toEqual({ error: { code: "invalid-request", message: GENERIC_INVALID } });
}

describe("POST /api/payments bad input", () => {
  it("SS-9.2: rejects a body that is not valid JSON", async () => {
    await expectInvalid(undefined, "{not json");
  });

  it("SS-9.2: rejects a body with the wrong types", async () => {
    await expectInvalid({ newPayeeName: 5, amountCents: "10", memo: null });
  });

  it("SS-9.2: rejects a body that is not an object", async () => {
    await expectInvalid([1, 2, 3]);
  });

  it("SS-9.3: accepts a payee name of 80 characters", async () => {
    const { status } = await create(newPayment({ newPayeeName: "a".repeat(80), amountCents: 1000 }));
    expect(status).toBe(201);
  });

  it("SS-9.3: rejects a payee name of 81 characters", async () => {
    await expectInvalid(newPayment({ newPayeeName: "a".repeat(81) }));
  });

  it("SS-9.3: rejects an empty payee name", async () => {
    await expectInvalid(newPayment({ newPayeeName: "" }));
  });

  it("SS-9.3: rejects a payee name of only spaces", async () => {
    await expectInvalid(newPayment({ newPayeeName: "    " }));
  });

  it("SS-9.3: accepts a memo of 200 characters", async () => {
    const { status } = await create(newPayment({ memo: "m".repeat(200), amountCents: 1000 }));
    expect(status).toBe(201);
  });

  it("SS-9.3: rejects a memo of 201 characters", async () => {
    await expectInvalid(newPayment({ memo: "m".repeat(201) }));
  });

  it("SS-9.5: rejects an amount of 10.5 cents", async () => {
    await expectInvalid(newPayment({ amountCents: 10.5 }));
  });

  it("SS-9.4: rejects both payeeId and newPayeeName", async () => {
    await expectInvalid(newPayment({ payeeId: "water-board" }));
  });

  it("SS-9.4: rejects neither payeeId nor newPayeeName", async () => {
    await expectInvalid({ amountCents: 1000, memo: "" });
  });

  it("SS-4.7: answers a zero amount with the plain-language message", async () => {
    const { status, json } = await create(newPayment({ amountCents: 0 }));
    expect(status).toBe(400);
    expect(json).toEqual({
      error: { code: "invalid-amount", message: "Please enter an amount greater than zero." },
    });
  });

  it("SS-4.3: answers an unknown payee id with 400 and the payee message", async () => {
    const { status, json } = await create({ payeeId: "nobody", amountCents: 1000, memo: "" });
    expect(status).toBe(400);
    expect(json.error).toEqual({ code: "unknown-payee", message: "Please choose who you're paying." });
  });
});

describe("payment id and answers bad input", () => {
  it.each([
    ["answers", () => answersRoute.POST(post({ answers: ALL_NO }), withId("bad id!"))],
    ["release", () => releaseRoute.POST(post(), withId("bad id!"))],
    ["cancel", () => cancelRoute.POST(post(), withId("bad id!"))],
  ])("SS-9.1: rejects a malformed payment id on %s", async (_name, call) => {
    const res = await call();
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid-request");
  });

  it("SS-9.2: rejects an answers body that is not valid JSON", async () => {
    const res = await answersRoute.POST(post(undefined, "{nope"), withId(UNKNOWN_ID));
    expect(res.status).toBe(400);
  });

  it("SS-5.4: rejects answers with a missing question id", async () => {
    const { pressured, ...missing } = ALL_NO;
    void pressured;
    const res = await answersRoute.POST(post({ answers: missing }), withId(UNKNOWN_ID));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: "invalid-answers", message: "Please answer every question with Yes or No." },
    });
  });

  it("SS-5.4: rejects answers with an unknown question id", async () => {
    const res = await answersRoute.POST(
      post({ answers: { ...ALL_NO, "made-up": "yes" } }),
      withId(UNKNOWN_ID),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid-answers");
  });

  it("SS-5.4: rejects an answer that is not yes or no", async () => {
    const res = await answersRoute.POST(
      post({ answers: { ...ALL_NO, secret: "maybe" } }),
      withId(UNKNOWN_ID),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid-answers");
  });
});

describe("conflicts and missing payments", () => {
  it("SS-7.5: answers an unknown id with 404 on every payment route", async () => {
    const calls = [
      answersRoute.POST(post({ answers: ALL_NO }), withId(UNKNOWN_ID)),
      releaseRoute.POST(post(), withId(UNKNOWN_ID)),
      cancelRoute.POST(post(), withId(UNKNOWN_ID)),
    ];
    for (const res of await Promise.all(calls)) {
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({
        error: { code: "not-found", message: "We couldn't find that payment." },
      });
    }
  });

  it("SS-9.6: answers 409 when releasing a payment that is not held", async () => {
    const { json } = await create(newPayment());
    const res = await releaseRoute.POST(post(), withId(json.payment.id));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: { code: "wrong-status", message: "This payment has already been dealt with." },
    });
  });

  it("SS-9.6: answers 409 when cancelling a cancelled payment", async () => {
    const { json } = await create(newPayment());
    await cancelRoute.POST(post(), withId(json.payment.id));
    const res = await cancelRoute.POST(post(), withId(json.payment.id));
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("wrong-status");
  });

  it("SS-9.6: answers 409 when the amount is more than the balance", async () => {
    const { status, json } = await create(newPayment({ amountCents: 1_245_001 }));
    expect(status).toBe(409);
    expect(json).toEqual({
      error: {
        code: "insufficient-funds",
        message: "You don't have enough in your account for this payment.",
      },
    });
    expect(await prisma.payment.count({ where: { status: "paused" } })).toBe(0);
  });
});

describe("happy paths through the routes", () => {
  it("SS-4.5: sends a payment with no pause reasons and debits the balance", async () => {
    const { status, json } = await create({ payeeId: "water-board", amountCents: 5_000, memo: "" });
    expect(status).toBe(201);
    expect(json.payment).toMatchObject({ status: "sent", isNewPayee: false, payee: "Water Board" });
    expect(json.pauseReasons).toEqual([]);
    const account = await prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(1_245_000 - 5_000);
  });

  it("SS-4.6: pauses a risky payment, returns the reasons, and leaves the balance", async () => {
    const { status, json } = await create(newPayment());
    expect(status).toBe(201);
    expect(json.payment).toMatchObject({ status: "paused", isNewPayee: true, holdReason: null });
    expect(json.pauseReasons).toEqual([{ kind: "new-payee-large-amount" }]);
    const account = await prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(1_245_000);
  });

  it("SS-5.2: sends the payment when every answer is no", async () => {
    const { json } = await create(newPayment());
    const res = await answersRoute.POST(post({ answers: ALL_NO }), withId(json.payment.id));
    expect(res.status).toBe(200);
    expect((await res.json()).payment.status).toBe("sent");
  });

  it("SS-5.3: holds the payment when an answer is yes", async () => {
    const { json } = await create(newPayment());
    const res = await answersRoute.POST(
      post({ answers: ALL_NO_EXCEPT_FIRST }),
      withId(json.payment.id),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).payment).toMatchObject({ status: "held", holdReason: "questions" });
  });

  it("SS-7.1: releases a held payment, sending it and debiting the balance", async () => {
    const { json } = await create(newPayment());
    await answersRoute.POST(post({ answers: ALL_NO_EXCEPT_FIRST }), withId(json.payment.id));
    const res = await releaseRoute.POST(post(), withId(json.payment.id));
    expect(res.status).toBe(200);
    expect((await res.json()).payment).toMatchObject({ status: "sent", holdReason: null });
    const account = await prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(1_245_000 - 60_000);
  });

  it("SS-7.2: cancels a held payment without changing the balance", async () => {
    const { json } = await create(newPayment());
    await answersRoute.POST(post({ answers: ALL_NO_EXCEPT_FIRST }), withId(json.payment.id));
    const res = await cancelRoute.POST(post(), withId(json.payment.id));
    expect(res.status).toBe(200);
    expect((await res.json()).payment.status).toBe("cancelled");
    const account = await prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(1_245_000);
  });

  it("SS-8.1: returns the balance, payees, and recent payments", async () => {
    const res = await accountRoute.GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.balanceCents).toBe(1_245_000);
    expect(json.payees.map((p: { id: string }) => p.id).sort()).toEqual([
      "corner-deli",
      "dr-patel",
      "water-board",
    ]);
    expect(json.recentPayments).toHaveLength(3);
  });

  it("SS-12.2: resets the demo through the route", async () => {
    await create(newPayment({ amountCents: 1000 }));
    const res = await resetRoute.POST();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ reset: true });
    expect(await prisma.payment.count()).toBe(3);
    const account = await prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(1_245_000);
  });
});

describe("the saved check in the answers route", () => {
  it("CM-10.1: accepts a messageCheckId", async () => {
    const created = await create(newPayment());
    const saved = await prisma.messageCheck.create({
      data: { codeVerdict: "no-record", linkVerdict: "no-links", phoneVerdict: "no-numbers" },
    });
    const res = await answersRoute.POST(
      post({ answers: ALL_NO_EXCEPT_FIRST, messageCheckId: saved.id }),
      withId(created.json.payment.id),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).payment).toMatchObject({ status: "held", holdReason: "suspicious-message" });
  });

  it("CM-10.1: accepts a null messageCheckId", async () => {
    const created = await create(newPayment());
    const res = await answersRoute.POST(
      post({ answers: ALL_NO, messageCheckId: null }),
      withId(created.json.payment.id),
    );
    expect(res.status).toBe(200);
  });

  it("CM-10.1: rejects a messageCheck object from the browser with 400", async () => {
    const created = await create(newPayment());
    const messageCheck = { id: "x", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
    const res = await answersRoute.POST(
      post({ answers: ALL_NO_EXCEPT_FIRST, messageCheck }),
      withId(created.json.payment.id),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "invalid-request", message: GENERIC_INVALID } });
    const row = await prisma.payment.findUniqueOrThrow({ where: { id: created.json.payment.id } });
    expect(row.status).toBe("paused");
  });

  it("CM-10.2: answers an unknown messageCheckId with 400 and unknown-check", async () => {
    const created = await create(newPayment());
    const res = await answersRoute.POST(
      post({ answers: ALL_NO_EXCEPT_FIRST, messageCheckId: "no-such-check" }),
      withId(created.json.payment.id),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "unknown-check",
        message: "We couldn't find that message check. Please check the message again.",
      },
    });
  });
});

describe("reviewing a payment", () => {
  const get = () => new Request("http://localhost/api/test");

  it("CM-10.5: GET returns the payment with its hold reason and linked check", async () => {
    const created = await create(newPayment());
    const saved = await prisma.messageCheck.create({
      data: { codeVerdict: "no-record", linkVerdict: "flagged", phoneVerdict: "no-numbers" },
    });
    const answered = await answersRoute.POST(
      post({ answers: ALL_NO_EXCEPT_FIRST, messageCheckId: saved.id }),
      withId(created.json.payment.id),
    );
    expect(answered.status).toBe(200);
    const res = await paymentRoute.GET(get(), withId(created.json.payment.id));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Object.keys(json)).toEqual(["payment"]);
    expect(json.payment).toMatchObject({
      id: created.json.payment.id,
      status: "held",
      holdReason: "suspicious-message",
      messageCheck: {
        id: saved.id,
        codeVerdict: "no-record",
        linkVerdict: "flagged",
        phoneVerdict: "no-numbers",
      },
    });
  });
  it("SS-14.2: answers a malformed id with 400", async () => {
    const res = await paymentRoute.GET(get(), withId("not an id!"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "invalid-request", message: GENERIC_INVALID } });
  });

  it("SS-14.2: answers an unknown id with 404", async () => {
    const res = await paymentRoute.GET(get(), withId(UNKNOWN_ID));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "not-found", message: "We couldn't find that payment." },
    });
  });
});

describe("response keys", () => {
  const PAYMENT_KEYS = [
    "holdReason",
    "amountCents",
    "id",
    "isNewPayee",
    "memo",
    "messageCheck",
    "payee",
    "status",
  ].sort();

  it("SS-9.9: create, answers, release, and cancel return only the documented keys", async () => {
    const created = await create(newPayment());
    expect(Object.keys(created.json).sort()).toEqual(["pauseReasons", "payment"]);
    expect(Object.keys(created.json.payment).sort()).toEqual(PAYMENT_KEYS);

    const id = created.json.payment.id;
    const held = await (await answersRoute.POST(post({ answers: ALL_NO_EXCEPT_FIRST }), withId(id))).json();
    expect(Object.keys(held)).toEqual(["payment"]);
    expect(Object.keys(held.payment).sort()).toEqual(PAYMENT_KEYS);

    const released = await (await releaseRoute.POST(post(), withId(id))).json();
    expect(Object.keys(released)).toEqual(["payment"]);
    expect(Object.keys(released.payment).sort()).toEqual(PAYMENT_KEYS);

    const second = await create(newPayment());
    const cancelled = await (await cancelRoute.POST(post(), withId(second.json.payment.id))).json();
    expect(Object.keys(cancelled)).toEqual(["payment"]);
    expect(Object.keys(cancelled.payment).sort()).toEqual(PAYMENT_KEYS);
  });

  it("SS-9.9 PD-2.3: the account summary returns only the documented keys, with ownerName", async () => {
    const json = await (await accountRoute.GET()).json();
    expect(Object.keys(json).sort()).toEqual(["balanceCents", "demoMode", "ownerName", "payees", "recentPayments"]);
    expect(json.ownerName).toBe("Margaret Chen");
    expect(Object.keys(json.payees[0]).sort()).toEqual(["id", "name"]);
    expect(Object.keys(json.recentPayments[0]).sort()).toEqual([
      "amountCents",
      "createdAt",
      "id",
      "payee",
      "status",
    ]);
  });
});
