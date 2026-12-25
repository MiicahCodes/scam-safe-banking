// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { env } from "@/server/env";
import { checkMessage } from "@/server/messageCheck";
import { useTestDatabase } from "./db";
vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});
// Wraps the real function so CM-8.7 can make it throw while every other test uses the real one.
vi.mock("@/server/messageCheck", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/messageCheck")>();
  return { ...original, checkMessage: vi.fn(original.checkMessage) };
});
const URL_ = "http://localhost/api/message-checks";
const LINK = "http://bad.example/malware-7731";
const NUMBER_TEXT = "(555) 555-0142";
const CODE = "HBL-2026-7777";
const TEXT = `Zebra-quartz-77 verify at ${LINK} or call ${NUMBER_TEXT}`;
const EMPTY_MESSAGE = "Please paste the message you want to check.";
const GENERIC_INVALID = "Something in that request wasn't right. Please check it and try again.";
const GENERIC_500 = "Something went wrong. Please try again.";
let prisma: PrismaClient;
let route: typeof import("@/app/api/message-checks/route");
let fetchMock: ReturnType<typeof vi.fn>;
beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  route = await import("@/app/api/message-checks/route");
});
beforeEach(async () => {
  const { resetDemoData } = await import("@/server/seed");
  await resetDemoData(prisma);
  env.GOOGLE_SAFE_BROWSING_API_KEY = "test-key-123";
  fetchMock = vi.fn(async (url: string) =>
    url.includes("safebrowsing")
      ? new Response(JSON.stringify({}), { status: 200 })
      : new Response(JSON.stringify([{ count: "0" }]), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await prisma.$disconnect();
});
function post(body?: unknown, raw?: string): Request {
  return new Request(URL_, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
}
async function send(body?: unknown, raw?: string) {
  const response = await route.POST(post(body, raw));
  const text = await response.text();
  return { status: response.status, text, json: JSON.parse(text) as Record<string, unknown> };
}
describe("POST /api/message-checks", () => {
  it("CM-8.1: a sent code gives exactly the documented keys, with sentAt and subject", async () => {
    const { status, json } = await send({ code: "HBL-2026-0892", message: "Your statement is ready." });
    expect(status).toBe(200);
    expect(Object.keys(json)).toEqual(["check"]);
    const check = json.check as Record<string, unknown>;
    expect(Object.keys(check).sort()).toEqual(["codeVerdict", "id", "linkVerdict", "phoneVerdict", "scamKeywords", "sentAt", "subject"]);
    expect(check).toMatchObject({
      codeVerdict: "sent",
      linkVerdict: "no-links",
      phoneVerdict: "no-numbers",
      sentAt: "2026-11-01T12:00:00.000Z",
      subject: "Your statement is ready",
    });
    expect(typeof check.id).toBe("string");
  });
  it("CM-8.1: a code that is not sent has no sentAt or subject key", async () => {
    const { status, json } = await send({ code: "HBL-2026-9999", message: "Hello" });
    expect(status).toBe(200);
    const check = json.check as Record<string, unknown>;
    expect(Object.keys(check).sort()).toEqual(["codeVerdict", "id", "linkVerdict", "phoneVerdict", "scamKeywords"]);
    expect(check.codeVerdict).toBe("no-record");
  });
  it("CM-8.1: a missing code is allowed and gives no-code", async () => {
    const { status, json } = await send({ message: "Hello" });
    expect(status).toBe(200);
    expect((json.check as Record<string, unknown>).codeVerdict).toBe("no-code");
  });
  it("CM-8.2: accepts a message of 5,000 characters and rejects 5,001", async () => {
    expect((await send({ message: "a".repeat(5000) })).status).toBe(200);
    const tooLong = await send({ message: "a".repeat(5001) });
    expect(tooLong.status).toBe(400);
  });
  it("CM-8.2: counts the message after trimming", async () => {
    expect((await send({ message: `  ${"a".repeat(5000)}  ` })).status).toBe(200);
  });
  it("CM-8.2: accepts a code of 40 characters and rejects 41", async () => {
    expect((await send({ code: "A".repeat(40), message: "Hello" })).status).toBe(200);
    expect((await send({ code: "A".repeat(41), message: "Hello" })).status).toBe(400);
  });
  it.each(["", "   ", "\n\t  "])("CM-8.3: an empty message %j gives 400 with the plain message", async (message) => {
    const { status, json } = await send({ message });
    expect(status).toBe(400);
    expect(json).toEqual({ error: { code: "empty-message", message: EMPTY_MESSAGE } });
  });
  it("CM-8.4: invalid JSON gives 400 with a plain-language message", async () => {
    const { status, json } = await send(undefined, "{not json");
    expect(status).toBe(400);
    expect(json).toEqual({ error: { code: "invalid-request", message: GENERIC_INVALID } });
  });
  it.each([
    ["a number message", { message: 123 }],
    ["a number code", { code: 5, message: "Hello" }],
    ["a missing message", { code: "HBL-2026-0892" }],
    ["an array body", ["Hello"]],
    ["a null body", null],
    ["an unknown field", { message: "Hello", extra: true }],
  ])("CM-8.4: %s gives 400", async (_name, body) => {
    const { status, json } = await send(body);
    expect(status).toBe(400);
    expect(typeof (json.error as Record<string, unknown>).message).toBe("string");
  });
  it("CM-8.5: a 200 response never contains the text, a link, a number, or the code", async () => {
    const { status, text } = await send({ code: CODE, message: TEXT });
    expect(status).toBe(200);
    for (const secret of ["Zebra-quartz-77", LINK, "malware-7731", "555-0142", "5555550142", NUMBER_TEXT, CODE]) {
      expect(text).not.toContain(secret);
    }
  });
  it("CM-8.5: a 400 response never contains the text or the code", async () => {
    const { status, text } = await send({ code: `${CODE}${"x".repeat(40)}`, message: TEXT });
    expect(status).toBe(400);
    expect(text).not.toContain("Zebra-quartz-77");
    expect(text).not.toContain(CODE);
  });
  it("CM-8.6: with no key and both services failing the answer is 200 with could-not-check", async () => {
    env.GOOGLE_SAFE_BROWSING_API_KEY = undefined;
    fetchMock.mockRejectedValue(new Error("network down"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { status, json } = await send({ code: CODE, message: TEXT });
    expect(status).toBe(200);
    expect(json.check).toMatchObject({
      codeVerdict: "no-record",
      linkVerdict: "could-not-check",
      phoneVerdict: "could-not-check",
    });
  });
  it("CM-8.7: an unexpected error gives the generic 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(checkMessage).mockRejectedValueOnce(new Error(`database down while checking ${TEXT}`));
    const { status, json, text } = await send({ message: TEXT });
    expect(status).toBe(500);
    expect(json).toEqual({ error: { code: "server-error", message: GENERIC_500 } });
    expect(text).not.toContain("Zebra-quartz-77");
  });
});
