// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { BANK_PHONE_NUMBER } from "@/lib/bank";
import { checkMessage } from "@/server/messageCheck";
import { useTestDatabase } from "./db";
vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});
const BANK_DIGITS = BANK_PHONE_NUMBER.replace(/\D/g, "").slice(-10);
const BANK_FORMATS = [
  BANK_PHONE_NUMBER,
  `(${BANK_DIGITS.slice(0, 3)}) ${BANK_DIGITS.slice(3, 6)}-${BANK_DIGITS.slice(6)}`,
  `${BANK_DIGITS.slice(0, 3)}.${BANK_DIGITS.slice(3, 6)}.${BANK_DIGITS.slice(6)}`,
  `+1 ${BANK_DIGITS.slice(0, 3)} ${BANK_DIGITS.slice(3, 6)} ${BANK_DIGITS.slice(6)}`,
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
  fetchMock = vi.fn(async () => new Response(JSON.stringify([{ count: "0" }]), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await prisma.$disconnect();
});
function fccUrls(): string[] {
  return fetchMock.mock.calls.map((call) => decodeURIComponent(String(call[0]))).filter((url) => url.includes("fcc.gov"));
}
describe("message check skips the bank's own number", () => {
  it.each(BANK_FORMATS)("CM-3.5: a message whose only number is the bank number (%s) gives no-numbers and makes no FCC request", async (format) => {
    const result = await checkMessage({ message: `Call us on ${format} if you have questions.` });
    expect(result.phoneVerdict).toBe("no-numbers");
    expect(fccUrls()).toEqual([]);
  });
  it("CM-3.5: a message with the bank number and another number looks up only the other number", async () => {
    const result = await checkMessage({ message: `Call ${BANK_FORMATS[1]} or 555-555-0142 now.` });
    expect(result.phoneVerdict).toBe("not-found");
    const urls = fccUrls();
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("555-555-0142");
    expect(urls[0]).not.toContain(`${BANK_DIGITS.slice(0, 3)}-${BANK_DIGITS.slice(3, 6)}-${BANK_DIGITS.slice(6)}`);
  });
});
