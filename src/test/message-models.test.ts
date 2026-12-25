// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});

beforeEach(async () => {
  // Children before parents: payments point to checks, checks point to sent messages.
  await prisma.payment.deleteMany();
  await prisma.messageCheck.deleteMany();
  await prisma.sentMessage.deleteMany();
  await prisma.apiCache.deleteMany();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const SENT_AT = new Date("2026-11-01T12:00:00Z");

describe("sent-message log model", () => {
  it("CM-1.1: saves a message with a code, a subject, and a sent time", async () => {
    await prisma.sentMessage.create({
      data: { code: "HBL-2026-0001", subject: "Hello", sentAt: SENT_AT },
    });
    const found = await prisma.sentMessage.findUnique({ where: { code: "HBL-2026-0001" } });
    expect(found?.subject).toBe("Hello");
    expect(found?.sentAt.toISOString()).toBe(SENT_AT.toISOString());
  });

  it("CM-1.1: rejects a second message with the same code", async () => {
    const data = { code: "HBL-2026-0001", subject: "Hello", sentAt: SENT_AT };
    await prisma.sentMessage.create({ data });
    await expect(prisma.sentMessage.create({ data })).rejects.toMatchObject({ code: "P2002" });
  });
});

describe("message check model", () => {
  it("CM-7.1: saves a check with its three verdicts and the matched sent message", async () => {
    const sent = await prisma.sentMessage.create({
      data: { code: "HBL-2026-0002", subject: "Statement", sentAt: SENT_AT },
    });
    const check = await prisma.messageCheck.create({
      data: {
        codeVerdict: "sent",
        linkVerdict: "not-flagged",
        phoneVerdict: "no-numbers",
        sentMessageId: sent.id,
      },
    });
    const found = await prisma.messageCheck.findUnique({
      where: { id: check.id },
      include: { sentMessage: true },
    });
    expect(found).toMatchObject({
      codeVerdict: "sent",
      linkVerdict: "not-flagged",
      phoneVerdict: "no-numbers",
      sentMessage: { code: "HBL-2026-0002", subject: "Statement" },
    });
    expect(found?.createdAt).toBeInstanceOf(Date);
  });

  it("CM-9.3: has no column that could hold text, links, or numbers", async () => {
    const rows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'MessageCheck'`;
    expect(rows.map((r) => r.column_name).sort()).toEqual(
      ["codeVerdict", "createdAt", "id", "linkVerdict", "phoneVerdict", "sentMessageId"].sort(),
    );
  });
});

describe("API cache model", () => {
  const key = "a".repeat(64);

  it("CM-6.1: saves a verdict under a hash key with a kind and a time", async () => {
    await prisma.apiCache.create({ data: { key, kind: "link", verdict: "flagged" } });
    const found = await prisma.apiCache.findUnique({ where: { key } });
    expect(found).toMatchObject({ key, kind: "link", verdict: "flagged" });
    expect(found?.checkedAt).toBeInstanceOf(Date);
  });

  it("CM-6.1: rejects a second row with the same key", async () => {
    await prisma.apiCache.create({ data: { key, kind: "link", verdict: "flagged" } });
    await expect(
      prisma.apiCache.create({ data: { key, kind: "phone", verdict: "reported" } }),
    ).rejects.toMatchObject({ code: "P2002" });
  });
});

describe("Safe Browsing key setting", () => {
  async function loadKey(): Promise<string | undefined> {
    vi.resetModules();
    const { env } = await import("@/server/env");
    return env.GOOGLE_SAFE_BROWSING_API_KEY;
  }

  it("CM-13.1: is undefined when the variable is empty", async () => {
    vi.stubEnv("GOOGLE_SAFE_BROWSING_API_KEY", "");
    expect(await loadKey()).toBeUndefined();
  });

  it("CM-13.1: is undefined when the variable is unset", async () => {
    vi.stubEnv("GOOGLE_SAFE_BROWSING_API_KEY", undefined);
    expect(await loadKey()).toBeUndefined();
  });

  it("CM-13.1: holds the value when set", async () => {
    vi.stubEnv("GOOGLE_SAFE_BROWSING_API_KEY", "test-key");
    expect(await loadKey()).toBe("test-key");
  });

  it("CM-13.1: the variable name does not start with NEXT_PUBLIC_", () => {
    const name = "GOOGLE_SAFE_BROWSING_API_KEY";
    expect(name.startsWith("NEXT_PUBLIC_")).toBe(false);
    const source = readFileSync(join(process.cwd(), "src/server/env.ts"), "utf8");
    expect(source).not.toContain("NEXT_PUBLIC_");
  });

  it("CM-13.2: .env.example lists the variable with an empty value", () => {
    const example = readFileSync(join(process.cwd(), ".env.example"), "utf8");
    expect(example.split("\n")).toContain("GOOGLE_SAFE_BROWSING_API_KEY=");
  });
});
