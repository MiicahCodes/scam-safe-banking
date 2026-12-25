// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { CACHE_TTL_MS, cacheKey, getAny, getFresh, put } from "@/server/apiCache";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;
const LINK = "https://example.test/secret-path";
const NUMBER = "2255252587";

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});
beforeEach(async () => {
  await prisma.apiCache.deleteMany();
});
afterEach(() => {
  vi.useRealTimers();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe("api cache", () => {
  it("CM-6.1: stores a verdict under a 64-character hex key with no link or number in the row", async () => {
    const key = cacheKey("link", LINK);
    await put(key, "link", "flagged");
    const rows = await prisma.apiCache.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].key).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0].verdict).toBe("flagged");
    expect(JSON.stringify(rows[0])).not.toContain("example.test");
  });

  it("CM-6.1: stores a phone verdict without the number in any column", async () => {
    await put(cacheKey("phone", NUMBER), "phone", "reported");
    const rows = await prisma.apiCache.findMany();
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows[0])).not.toContain(NUMBER);
  });

  it("CM-6.3: getFresh returns a verdict under 1 hour old", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T10:00:00Z"));
    const key = cacheKey("link", LINK);
    await put(key, "link", "not-flagged");
    vi.setSystemTime(new Date(Date.now() + CACHE_TTL_MS - 1000));
    expect(await getFresh(key)).toBe("not-flagged");
  });

  it("CM-6.3: getFresh returns nothing for a verdict over 1 hour old", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T10:00:00Z"));
    const key = cacheKey("link", LINK);
    await put(key, "link", "not-flagged");
    vi.setSystemTime(new Date(Date.now() + CACHE_TTL_MS + 1000));
    expect(await getFresh(key)).toBeNull();
  });

  it("CM-6.3: getFresh returns nothing for a key that was never stored", async () => {
    expect(await getFresh(cacheKey("link", LINK))).toBeNull();
  });

  it("CM-6.4: getAny returns an older verdict", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T10:00:00Z"));
    const key = cacheKey("phone", NUMBER);
    await put(key, "phone", "reported");
    vi.setSystemTime(new Date(Date.now() + 10 * CACHE_TTL_MS));
    expect(await getAny(key)).toBe("reported");
  });

  it("CM-6.4: getAny returns nothing for a key that was never stored", async () => {
    expect(await getAny(cacheKey("phone", NUMBER))).toBeNull();
  });

  it("CM-6.2: gives the same value different keys under link and phone", () => {
    expect(cacheKey("link", NUMBER)).not.toBe(cacheKey("phone", NUMBER));
  });

  it("CM-6.2: the key does not contain the value", () => {
    const key = cacheKey("phone", NUMBER);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain(NUMBER);
    expect(cacheKey("link", LINK)).not.toContain("example");
  });
});
