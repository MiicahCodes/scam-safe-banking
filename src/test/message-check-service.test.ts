// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { env } from "@/server/env";
import { checkMessage, getMessageCheck } from "@/server/messageCheck";
import { useTestDatabase } from "./db";
// env.ts reads process.env once at import, so the tests change the key on a mutable copy.
vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});
const LINK = "http://bad.example/malware-7731";
const NUMBER_TEXT = "(555) 555-0142";
const CODE = "HBL-2026-7777";
const MESSAGE = `Urgent: verify now at ${LINK} or call ${NUMBER_TEXT}. Reference ${CODE}. Zebra-quartz-77.`;
const PRIVATE_STRINGS = [
  MESSAGE,
  "Zebra-quartz-77",
  LINK,
  "malware-7731",
  NUMBER_TEXT,
  "555-0142",
  "5555550142",
  "555-555-0142",
  CODE,
  CODE.toLowerCase(),
];
let prisma: PrismaClient;
let fetchMock: ReturnType<typeof vi.fn>;
beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});
beforeEach(async () => {
  const { resetDemoData } = await import("@/server/seed");
  await resetDemoData(prisma);
  env.GOOGLE_SAFE_BROWSING_API_KEY = "test-key-123";
  fetchMock = vi.fn(async (url: string) => {
    if (url.includes("safebrowsing")) {
      return new Response(JSON.stringify({ matches: [{ threat: { url: LINK } }] }), { status: 200 });
    }
    return new Response(JSON.stringify([{ count: "0" }]), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await prisma.$disconnect();
});
function spyOnConsole(): string[] {
  const seen: string[] = [];
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      seen.push(
        args.map((a) => (a instanceof Error ? `${a.name} ${a.message} ${a.stack}` : JSON.stringify(a) ?? String(a))).join(" "),
      );
    });
  }
  return seen;
}
async function allRowsAsText(): Promise<string> {
  const tables = await prisma.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'`;
  expect(tables.length).toBeGreaterThan(0);
  const parts: string[] = [];
  for (const { table_name } of tables) {
    // The table names come from the database itself, not from user input.
    const rows = await prisma.$queryRawUnsafe<{ row: string }[]>(
      `SELECT row_to_json(t)::text AS row FROM "${table_name}" t`,
    );
    parts.push(...rows.map((r) => r.row));
  }
  return parts.join("\n").toLowerCase();
}
function expectNoPrivateStrings(text: string) {
  for (const secret of PRIVATE_STRINGS) expect(text).not.toContain(secret.toLowerCase());
}
describe("message check service", () => {
  it("CM-7.1: saves a check with its three verdicts and returns its id", async () => {
    const result = await checkMessage({ code: "hbl-2026-9999", message: MESSAGE });
    expect(result.id).not.toBe("");
    const row = await prisma.messageCheck.findUnique({ where: { id: result.id } });
    expect(row).toMatchObject({ codeVerdict: "no-record", linkVerdict: "flagged", phoneVerdict: "not-found" });
    expect(result).toMatchObject({ codeVerdict: "no-record", linkVerdict: "flagged", phoneVerdict: "not-found" });
  });
  it("CM-7.1: getMessageCheck returns the saved check with sentAt and subject for a sent code", async () => {
    const result = await checkMessage({ code: " hbl-2026-0892 ", message: "Your statement is ready." });
    const found = await getMessageCheck(result.id);
    expect(found).toEqual({
      id: result.id,
      codeVerdict: "sent",
      linkVerdict: "no-links",
      phoneVerdict: "no-numbers",
      sentAt: "2026-11-01T12:00:00.000Z",
      subject: "Your statement is ready",
    });
  });
  it("CM-7.1: getMessageCheck leaves out sentAt and subject when the code is not sent, and returns null for an unknown id", async () => {
    const result = await checkMessage({ message: "No code here." });
    const found = await getMessageCheck(result.id);
    expect(found).toEqual({ id: result.id, codeVerdict: "no-code", linkVerdict: "no-links", phoneVerdict: "no-numbers" });
    expect(await getMessageCheck("c000000000000000000000000")).toBeNull();
  });
  it("CM-9.1 and CM-9.3: no row in any table holds the text, the link, the number, or the code", async () => {
    await checkMessage({ code: CODE, message: MESSAGE });
    expectNoPrivateStrings(await allRowsAsText());
  });
  it("CM-9.1 and CM-9.3: nothing is stored from the text when both services fail", async () => {
    fetchMock.mockRejectedValue(new Error(`connect failed for ${LINK} ${NUMBER_TEXT}`));
    await checkMessage({ code: CODE, message: MESSAGE });
    expectNoPrivateStrings(await allRowsAsText());
  });
  it("CM-9.2: the console never sees the text, link, number, code, or key", async () => {
    const seen = spyOnConsole();
    await checkMessage({ code: CODE, message: MESSAGE });
    expect(seen.join("\n")).not.toContain("test-key-123");
    expectNoPrivateStrings(seen.join("\n").toLowerCase());
  });
  it("CM-9.2: the console never sees them when both services fail", async () => {
    const seen = spyOnConsole();
    fetchMock.mockRejectedValue(
      new Error(`connect failed for ${LINK} ${NUMBER_TEXT} ${CODE} https://safebrowsing.googleapis.com key=test-key-123`),
    );
    const result = await checkMessage({ code: CODE, message: MESSAGE });
    expect(result).toMatchObject({ linkVerdict: "could-not-check", phoneVerdict: "could-not-check" });
    const text = seen.join("\n").toLowerCase();
    expect(text).not.toContain("test-key-123");
    expect(text).not.toContain("safebrowsing.googleapis.com");
    expectNoPrivateStrings(text);
  });
});
