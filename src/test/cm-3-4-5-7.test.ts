// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { env } from "@/server/env";
import { checkMessage } from "@/server/messageCheck";
import { holdDecision } from "@/server/holdDecision";
import { isSuspiciousResult } from "@/lib/isSuspiciousResult";
import type { Answers } from "@/types/payment";
import { useTestDatabase } from "./db";
// env.ts reads process.env once at import, so the tests set the key on a mutable copy.
vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});
const ALL_NO: Answers = {
  "contacted-first": "no",
  pressured: "no",
  secret: "no",
  "gift-cards-or-crypto": "no",
};
const SENT_CODE = "HBL-2026-0892";
const LINK = "http://site1.example/p1";
const MESSAGE_WORDS = "zebrafish quietly marmalade";
let prisma: PrismaClient;
let requests: { url: string; body: string }[];
function stubFetch(fccCount: string) {
  requests = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = typeof init?.body === "string" ? init.body : "";
      requests.push({ url: String(url), body });
      if (String(url).includes("safebrowsing")) return new Response("{}", { status: 200 });
      return new Response(JSON.stringify([{ count: fccCount }]), { status: 200 });
    }),
  );
}
beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});
beforeEach(async () => {
  env.GOOGLE_SAFE_BROWSING_API_KEY = "test-key-123";
  const { resetDemoData } = await import("@/server/seed");
  await resetDemoData(prisma);
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await prisma.$disconnect();
});
describe("CM-3.4 requests carry only links and numbers", () => {
  it("CM-3.4: sends Safe Browsing only the link and FCC only the formatted number", async () => {
    stubFetch("0");
    const message = `${MESSAGE_WORDS} ${LINK} phone us (555) 555-0142 today`;
    await checkMessage({ code: "HBL-2026-4321", message });
    const sb = requests.filter((r) => r.url.includes("safebrowsing"));
    const fcc = requests.filter((r) => r.url.includes("opendata.fcc.gov"));
    expect(sb).toHaveLength(1);
    expect(fcc).toHaveLength(1);
    const body = JSON.parse(sb[0].body) as { client: unknown; threatInfo: { threatEntries: unknown } };
    expect(body.threatInfo.threatEntries).toEqual([{ url: LINK }]);
    expect(body.client).toEqual({ clientId: "harborlight-demo", clientVersion: "1.0" });
    const fccUrl = decodeURIComponent(fcc[0].url.replace(/\+/g, " "));
    expect(fccUrl).toContain("555-555-0142");
    expect(fccUrl).not.toContain("(555)");
    for (const secret of [...MESSAGE_WORDS.split(" "), "HBL-2026-4321", "phone us"]) {
      for (const r of requests) {
        expect(`${r.url} ${r.body}`.toLowerCase()).not.toContain(secret.toLowerCase());
      }
    }
  });
});
describe("CM-5.7 a reported phone number does not change the hold decision", () => {
  it("CM-5.7: a reported number with a sent code is not suspicious and does not hold the payment", async () => {
    stubFetch("3");
    const result = await checkMessage({ code: SENT_CODE, message: "Your statement is ready. Call (555) 555-0142." });
    expect(result.phoneVerdict).toBe("reported");
    expect(result.codeVerdict).toBe("sent");
    expect(isSuspiciousResult(result)).toBe(false);
    expect(holdDecision(ALL_NO, result)).toEqual({ outcome: "proceed", reason: null });
    const { createPayment, submitAnswers } = await import("@/server/payments");
    const created = await createPayment({ newPayeeName: "Someone New", amountCents: 60_000, memo: "" });
    if (!created.ok) throw new Error("payment was not created");
    const submitted = await submitAnswers(created.value.payment.id, ALL_NO, result.id);
    expect(submitted.ok).toBe(true);
    if (submitted.ok) expect(submitted.value.payment.status).toBe("sent");
  });
});
