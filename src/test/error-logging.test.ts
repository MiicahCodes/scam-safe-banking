// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const LEAK_CODE = "HBL-2026-LEAKCODE";
const LEAK_MESSAGE = `Invalid prisma.sentMessage.findFirst() invocation for ${LEAK_CODE}`;
const LEAK_STACK = `Error: ${LEAK_MESSAGE}\n    at /secret/stack/path.ts:99:1`;

// The service and the database are outside the routes, so they are what is mocked.
const mocks = vi.hoisted(() => ({
  checkMessage: vi.fn(),
  getAccountSummary: vi.fn(),
}));
vi.mock("@/server/messageCheck", () => ({ checkMessage: mocks.checkMessage }));
vi.mock("@/server/account", () => ({ getAccountSummary: mocks.getAccountSummary }));
vi.mock("@/server/db", () => ({ prisma: {} }));
vi.mock("@/server/env", () => ({ env: { DEMO_MODE: true } }));

import * as checkRoute from "@/app/api/message-checks/route";
import * as accountRoute from "@/app/api/account/route";

const GENERIC_BODY = { error: { code: "server-error", message: "Something went wrong. Please try again." } };
const METHODS = ["log", "info", "warn", "error", "debug"] as const;

function leakyError(): Error {
  const error = new Error(LEAK_MESSAGE);
  error.name = "PrismaClientKnownRequestError";
  error.stack = LEAK_STACK;
  Object.assign(error, { code: "P2002", meta: { target: [LEAK_CODE] }, arguments: { where: { code: LEAK_CODE } } });
  return error;
}

// Walks Error objects too, because JSON.stringify skips their message and stack.
function deepText(value: unknown, seen = new Set<unknown>()): string {
  if (typeof value === "string") return value;
  if (typeof value !== "object" || value === null) return String(value);
  if (seen.has(value)) return "";
  seen.add(value);
  const parts: string[] = [];
  if (value instanceof Error) parts.push(value.name, value.message, value.stack ?? "");
  for (const key of Object.getOwnPropertyNames(value)) {
    parts.push(key, deepText((value as Record<string, unknown>)[key], seen));
  }
  return parts.join(" ");
}

let calls: { method: string; args: unknown[] }[];
beforeEach(() => {
  calls = [];
  for (const method of METHODS) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      calls.push({ method, args });
    });
  }
});
afterEach(() => {
  vi.restoreAllMocks();
  mocks.checkMessage.mockReset();
  mocks.getAccountSummary.mockReset();
});

const post = () =>
  new Request("http://localhost/api/message-checks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: LEAK_CODE, message: `Your reference is ${LEAK_CODE}` }),
  });

const cases: [string, () => Promise<Response>, () => void][] = [
  ["POST /api/message-checks", () => checkRoute.POST(post()), () => mocks.checkMessage.mockRejectedValue(leakyError())],
  ["GET /api/account", () => accountRoute.GET(), () => mocks.getAccountSummary.mockRejectedValue(leakyError())],
];

describe("CM-9.4: unexpected errors log only the name and code", () => {
  it.each(cases)("CM-9.4: %s answers the generic 500 and logs no message, stack, or arguments", async (_n, call, arrange) => {
    arrange();
    const res = await call();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(GENERIC_BODY);

    expect(calls.some((c) => c.method === "error")).toBe(true);
    const logged = calls.map((c) => deepText(c.args)).join("\n");
    expect(logged).not.toContain(LEAK_CODE);
    expect(logged).not.toContain(LEAK_MESSAGE);
    expect(logged).not.toContain("invocation");
    expect(logged).not.toContain("/secret/stack/path.ts");
    expect(logged).toContain("PrismaClientKnownRequestError");
    expect(logged).toContain("P2002");
  });

  it("CM-9.4: logs a fixed label, the name, and the code", async () => {
    mocks.checkMessage.mockRejectedValue(leakyError());
    await checkRoute.POST(post());
    const errorCalls = calls.filter((c) => c.method === "error");
    expect(errorCalls).toHaveLength(1);
    expect(errorCalls[0].args).toEqual(["Unexpected error", "PrismaClientKnownRequestError", "P2002"]);
  });

  it("CM-9.4: a plain Error with no code logs the name only", async () => {
    mocks.getAccountSummary.mockRejectedValue(new Error(`boom ${LEAK_CODE}`));
    const res = await accountRoute.GET();
    expect(res.status).toBe(500);
    const errorCalls = calls.filter((c) => c.method === "error");
    expect(errorCalls).toHaveLength(1);
    expect(errorCalls[0].args).toEqual(["Unexpected error", "Error"]);
    expect(calls.map((c) => deepText(c.args)).join("\n")).not.toContain(LEAK_CODE);
  });

  it("CM-9.4: a thrown non-Error value logs no content", async () => {
    mocks.getAccountSummary.mockRejectedValue(`raw string ${LEAK_CODE}`);
    const res = await accountRoute.GET();
    expect(res.status).toBe(500);
    expect(calls.map((c) => deepText(c.args)).join("\n")).not.toContain(LEAK_CODE);
  });
});
