// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { cacheKey } from "@/server/apiCache";
import { checkLinks } from "@/server/safeBrowsing";
import { env } from "@/server/env";
import { useTestDatabase } from "./db";

// env.ts reads process.env once at import, so the tests change the key on a mutable copy.
vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});

const ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find";
const KEY = "test-key-123";
const BAD = "http://bad.example/malware";
const GOOD = "https://good.example/page";
const DAY_MS = 86_400_000;

let prisma: PrismaClient;
let fetchMock: ReturnType<typeof vi.fn>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function sentBody(): { client: unknown; threatInfo: Record<string, unknown> } {
  const init = fetchMock.mock.calls[0][1] as RequestInit;
  return JSON.parse(init.body as string);
}

async function seedOldVerdict(link: string, verdict: string, ageMs = 2 * DAY_MS) {
  await prisma.apiCache.create({
    data: { key: cacheKey("link", link), kind: "link", verdict, checkedAt: new Date(Date.now() - ageMs) },
  });
}

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});
beforeEach(async () => {
  await prisma.apiCache.deleteMany();
  env.GOOGLE_SAFE_BROWSING_API_KEY = KEY;
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe("Safe Browsing client", () => {
  it("CM-4.1: sends one POST for all links with the fixed threat settings", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    await checkLinks([BAD, GOOD]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe("POST");
    const body = sentBody();
    expect(body.client).toEqual({ clientId: "harborlight-demo", clientVersion: "1.0" });
    expect(body.threatInfo.threatTypes).toEqual([
      "MALWARE",
      "SOCIAL_ENGINEERING",
      "UNWANTED_SOFTWARE",
      "POTENTIALLY_HARMFUL_APPLICATION",
    ]);
    expect(body.threatInfo.platformTypes).toEqual(["ANY_PLATFORM"]);
    expect(body.threatInfo.threatEntryTypes).toEqual(["URL"]);
    expect(body.threatInfo.threatEntries).toEqual([{ url: BAD }, { url: GOOD }]);
  });

  it("CM-4.8: sends the key in the x-goog-api-key header and not in the URL", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    await checkLinks([GOOD]);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe(KEY);
    expect(url).not.toContain(KEY);
    expect(url).not.toContain("key=");
  });

  it("CM-4.2: flags only the link that matched", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ matches: [{ threatType: "MALWARE", threat: { url: BAD } }] }),
    );
    const result = await checkLinks([BAD, GOOD]);
    expect(result.get(BAD)).toBe("flagged");
    expect(result.get(GOOD)).toBe("not-flagged");
  });

  it("CM-4.3: an empty {} response means none of the links are flagged", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    const result = await checkLinks([BAD, GOOD]);
    expect(result.get(BAD)).toBe("not-flagged");
    expect(result.get(GOOD)).toBe("not-flagged");
  });

  it("CM-4.4: with no links, sends no request and returns an empty map", async () => {
    const result = await checkLinks([]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.size).toBe(0);
  });

  it("CM-4.5: with no key, sends no request and reports could-not-check", async () => {
    env.GOOGLE_SAFE_BROWSING_API_KEY = undefined;
    const result = await checkLinks([BAD, GOOD]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.get(BAD)).toBe("could-not-check");
    expect(result.get(GOOD)).toBe("could-not-check");
  });

  describe("CM-4.6: when the service fails", () => {
    const failures: Array<[string, () => void]> = [
      ["a network error", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
      ["an HTTP 500", () => fetchMock.mockResolvedValue(new Response("oops", { status: 500 }))],
      ["an unreadable body", () => fetchMock.mockResolvedValue(new Response("not json{", { status: 200 }))],
    ];

    for (const [name, arrange] of failures) {
      it(`CM-4.6: ${name} gives a cached verdict of any age when there is one`, async () => {
        await seedOldVerdict(BAD, "flagged");
        arrange();
        const result = await checkLinks([BAD]);
        expect(result.get(BAD)).toBe("flagged");
      });

      it(`CM-4.6: ${name} gives could-not-check when nothing is cached`, async () => {
        arrange();
        const result = await checkLinks([GOOD]);
        expect(result.get(GOOD)).toBe("could-not-check");
      });
    }

    function arrangeHang() {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
    }

    async function runPastTimeout(links: string[]) {
      const pending = checkLinks(links);
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
      await vi.advanceTimersByTimeAsync(3500);
      return pending;
    }

    it("CM-4.6: a request that never finishes gives a cached verdict when there is one", async () => {
      await seedOldVerdict(BAD, "flagged");
      arrangeHang();
      const result = await runPastTimeout([BAD]);
      expect(result.get(BAD)).toBe("flagged");
    }, 2000);

    it("CM-4.6: a request that never finishes gives could-not-check when nothing is cached", async () => {
      arrangeHang();
      const result = await runPastTimeout([GOOD]);
      expect(result.get(GOOD)).toBe("could-not-check");
    }, 2000);
  });

  it("CM-6.3: a fresh cached link is not sent and an uncached one still is", async () => {
    await seedOldVerdict(BAD, "flagged", 60_000);
    fetchMock.mockResolvedValue(jsonResponse({}));
    const result = await checkLinks([BAD, GOOD]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentBody().threatInfo.threatEntries).toEqual([{ url: GOOD }]);
    expect(result.get(BAD)).toBe("flagged");
    expect(result.get(GOOD)).toBe("not-flagged");
  });

  it("CM-6.3: when every link is fresh in the cache, no request is sent", async () => {
    await seedOldVerdict(GOOD, "not-flagged", 60_000);
    const result = await checkLinks([GOOD]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.get(GOOD)).toBe("not-flagged");
  });

  it("CM-6.5: a failed request stores nothing", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    await checkLinks([BAD, GOOD]);
    expect(await prisma.apiCache.count()).toBe(0);
  });

  describe("CM-6.6: when the cache write fails after the service answered", () => {
    function failWrites() {
      const failure = new Error(`write failed for ${BAD} with key ${KEY}`);
      failure.name = "CacheWriteError";
      vi.spyOn(prisma.apiCache, "upsert").mockRejectedValue(failure);
      return {
        warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
        error: vi.spyOn(console, "error").mockImplementation(() => {}),
        log: vi.spyOn(console, "log").mockImplementation(() => {}),
      };
    }
    afterEach(() => {
      vi.restoreAllMocks();
    });
    it("CM-6.6: a flagged link is still flagged and a not-flagged link is still not-flagged", async () => {
      failWrites();
      fetchMock.mockResolvedValue(
        jsonResponse({ matches: [{ threatType: "MALWARE", threat: { url: BAD } }] }),
      );
      const result = await checkLinks([BAD, GOOD]);
      expect(result.get(BAD)).toBe("flagged");
      expect(result.get(GOOD)).toBe("not-flagged");
    });
    it("CM-6.6: the only log is a fixed label and the error name", async () => {
      const spies = failWrites();
      fetchMock.mockResolvedValue(
        jsonResponse({ matches: [{ threatType: "MALWARE", threat: { url: BAD } }] }),
      );
      await checkLinks([BAD, GOOD]);
      const calls = [...spies.warn.mock.calls, ...spies.error.mock.calls, ...spies.log.mock.calls];
      expect(calls.length).toBeGreaterThan(0);
      for (const args of calls) {
        expect(args).toHaveLength(2);
        expect(typeof args[0]).toBe("string");
        expect(args[1]).toBe("CacheWriteError");
        expect(JSON.stringify(args)).not.toContain(BAD);
        expect(JSON.stringify(args)).not.toContain(KEY);
      }
    });
  });
  it("CM-6.1: a successful request stores one verdict per link, hashed, with no link in any column", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ matches: [{ threatType: "MALWARE", threat: { url: BAD } }] }),
    );
    await checkLinks([BAD, GOOD]);
    const rows = await prisma.apiCache.findMany();
    expect(rows).toHaveLength(2);
    const byKey = new Map(rows.map((row) => [row.key, row]));
    expect(byKey.get(cacheKey("link", BAD))?.verdict).toBe("flagged");
    expect(byKey.get(cacheKey("link", GOOD))?.verdict).toBe("not-flagged");
    const stored = JSON.stringify(rows);
    expect(stored).not.toContain("example");
  });
});
