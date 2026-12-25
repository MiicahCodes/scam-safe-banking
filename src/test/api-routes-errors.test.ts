// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The service is outside the routes, so it is the thing to mock here. The database is not touched.
// vi.mock factories are hoisted above imports, so BOOM must be hoisted too.
const BOOM = vi.hoisted(() => new Error("relation \"Payment\" does not exist at /secret/path.ts:12"));

vi.mock("@/server/payments", () => ({
  createPayment: vi.fn().mockRejectedValue(BOOM),
  submitAnswers: vi.fn().mockRejectedValue(BOOM),
  releasePayment: vi.fn().mockRejectedValue(BOOM),
  cancelPayment: vi.fn().mockRejectedValue(BOOM),
}));
vi.mock("@/server/account", () => ({ getAccountSummary: vi.fn().mockRejectedValue(BOOM) }));
vi.mock("@/server/seed", () => ({
  MARGARET_ACCOUNT_ID: "margaret",
  resetDemoData: vi.fn().mockRejectedValue(BOOM),
}));
vi.mock("@/server/db", () => ({ prisma: {} }));
vi.mock("@/server/env", () => ({ env: { DEMO_MODE: true } }));

import * as accountRoute from "@/app/api/account/route";
import * as paymentsRoute from "@/app/api/payments/route";
import * as answersRoute from "@/app/api/payments/[id]/answers/route";
import * as releaseRoute from "@/app/api/payments/[id]/release/route";
import * as cancelRoute from "@/app/api/payments/[id]/cancel/route";
import * as resetRoute from "@/app/api/demo/reset/route";

const GENERIC_BODY = { error: { code: "server-error", message: "Something went wrong. Please try again." } };
const ID = "c000000000000000000000000";
const ctx = { params: Promise.resolve({ id: ID }) };
const post = (body?: unknown) =>
  new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const answers = { "contacted-first": "no", pressured: "no", secret: "no", "gift-cards-or-crypto": "no" };

const routes: [string, () => Promise<Response>][] = [
  ["GET /api/account", () => accountRoute.GET()],
  ["POST /api/payments", () => paymentsRoute.POST(post({ newPayeeName: "A", amountCents: 100, memo: "" }))],
  ["POST answers", () => answersRoute.POST(post({ answers }), ctx)],
  ["POST release", () => releaseRoute.POST(post(), ctx)],
  ["POST cancel", () => cancelRoute.POST(post(), ctx)],
  ["POST /api/demo/reset", () => resetRoute.POST()],
];

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  errorSpy.mockRestore();
});

describe("unexpected errors", () => {
  it.each(routes)("SS-9.7: %s answers the generic 500 with no internal details", async (_name, call) => {
    const res = await call();
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual(GENERIC_BODY);
    expect(text).not.toContain("relation");
    expect(text).not.toContain("secret");
  });

  it.each(routes)("SS-9.8: %s logs the error once", async (_name, call) => {
    await call();
    expect(errorSpy).toHaveBeenCalledTimes(1);
    // CM-9.4: a fixed label and the error's name only; this error has no code.
    expect(errorSpy).toHaveBeenCalledWith("Unexpected error", "Error");
  });
});
