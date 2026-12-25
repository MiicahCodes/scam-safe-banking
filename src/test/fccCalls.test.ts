// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { cacheKey } from "@/server/apiCache";
import { checkNumbers, formatForFcc } from "@/server/fccCalls";
import { useTestDatabase } from "./db";

const ENDPOINT = "https://opendata.fcc.gov/resource/3xyp-aqkj.json";
const NUMBER_A = "2255252587";
const NUMBER_B = "3105550142";
const DAY_MS = 86_400_000;

let prisma: PrismaClient;
let fetchMock: ReturnType<typeof vi.fn>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function requestUrl(call = 0): URL {
  return new URL(fetchMock.mock.calls[call][0] as string);
}

async function seedOldVerdict(number: string, verdict: string, ageMs = 2 * DAY_MS) {
  await prisma.apiCache.create({
    data: { key: cacheKey("phone", number), kind: "phone", verdict, checkedAt: new Date(Date.now() - ageMs) },
  });
}

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});
beforeEach(async () => {
  await prisma.apiCache.deleteMany();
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

describe("FCC client", () => {
  it("CM-5.1: sends one GET per number with a count query on both number fields", async () => {
    fetchMock.mockImplementation(async () => jsonResponse([{ count: "0" }]));
    await checkNumbers([NUMBER_A, NUMBER_B]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const where = new Set<string>();
    for (let i = 0; i < 2; i++) {
      const url = requestUrl(i);
      const init = fetchMock.mock.calls[i][1] as RequestInit | undefined;
      expect(`${url.origin}${url.pathname}`).toBe(ENDPOINT);
      expect(init?.method ?? "GET").toBe("GET");
      expect(url.searchParams.get("$select")).toBe("count(*)");
      where.add(url.searchParams.get("$where") ?? "");
    }
    expect(where).toEqual(
      new Set([
        "caller_id_number='225-525-2587' OR advertiser_business_phone_number='225-525-2587'",
        "caller_id_number='310-555-0142' OR advertiser_business_phone_number='310-555-0142'",
      ]),
    );
  });

  it("CM-5.1: a count above 0 gives reported", async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ count: "3" }]));
    const result = await checkNumbers([NUMBER_A]);
    expect(result.get(NUMBER_A)).toBe("reported");
  });

  it("CM-5.2: a count of 0 gives not-found", async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ count: "0" }]));
    const result = await checkNumbers([NUMBER_A]);
    expect(result.get(NUMBER_A)).toBe("not-found");
  });

  it("CM-5.3: with no numbers, sends no request and returns an empty map", async () => {
    const result = await checkNumbers([]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.size).toBe(0);
  });

  describe("CM-5.4: only 10 digits reach the query", () => {
    it("CM-5.4: formatForFcc writes ten digits as NNN-NNN-NNNN", () => {
      expect(formatForFcc("2255252587")).toBe("225-525-2587");
    });

    for (const bad of ["", "225525258", "22552525871", "225-525-2587", "225525258a", "2255252587 ", "' OR 1=1 --"]) {
      it(`CM-5.4: formatForFcc rejects ${JSON.stringify(bad)}`, () => {
        expect(() => formatForFcc(bad)).toThrow();
      });
    }

    it("CM-5.4: a request built from digits has no quotes or SoQL keywords from message text", async () => {
      fetchMock.mockResolvedValue(jsonResponse([{ count: "0" }]));
      await checkNumbers([NUMBER_A]);
      const where = requestUrl().searchParams.get("$where") ?? "";
      // Remove the fixed query shape; what is left must be only the number twice.
      const rest = where
        .replace("caller_id_number='225-525-2587'", "")
        .replace("advertiser_business_phone_number='225-525-2587'", "")
        .trim();
      expect(rest).toBe("OR");
      expect(where.match(/'/g)).toHaveLength(4);
    });

    it("CM-5.4: checkNumbers ignores a string that is not 10 digits and sends no request", async () => {
      const injected = "2255252587' OR caller_id_number!='";
      const result = await checkNumbers([injected]);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(result.has(injected)).toBe(false);
    });
  });

  it("CM-5.5: sends no api key header and no key in the URL", async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ count: "0" }]));
    await checkNumbers([NUMBER_A]);
    const init = fetchMock.mock.calls[0][1] as RequestInit | undefined;
    const headers = new Headers(init?.headers);
    expect([...headers.keys()].filter((name) => /key|token|authorization/i.test(name))).toEqual([]);
    const url = requestUrl();
    expect([...url.searchParams.keys()].filter((name) => /key|token/i.test(name))).toEqual([]);
  });

  describe("CM-5.5: when the service fails", () => {
    const failures: Array<[string, () => void]> = [
      ["a network error", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
      ["an HTTP 500", () => fetchMock.mockResolvedValue(new Response("oops", { status: 500 }))],
      ["an unreadable body", () => fetchMock.mockResolvedValue(new Response("not json{", { status: 200 }))],
    ];

    for (const [name, arrange] of failures) {
      it(`CM-5.5: ${name} gives a cached verdict of any age when there is one`, async () => {
        await seedOldVerdict(NUMBER_A, "reported");
        arrange();
        const result = await checkNumbers([NUMBER_A]);
        expect(result.get(NUMBER_A)).toBe("reported");
      });

      it(`CM-5.5: ${name} gives could-not-check when nothing is cached`, async () => {
        arrange();
        const result = await checkNumbers([NUMBER_B]);
        expect(result.get(NUMBER_B)).toBe("could-not-check");
      });
    }

    function arrangeHang() {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
    }

    async function runPastTimeout(numbers: string[]) {
      const pending = checkNumbers(numbers);
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
      await vi.advanceTimersByTimeAsync(3500);
      return pending;
    }

    it("CM-5.5: a request that never finishes gives a cached verdict when there is one", async () => {
      await seedOldVerdict(NUMBER_A, "reported");
      arrangeHang();
      const result = await runPastTimeout([NUMBER_A]);
      expect(result.get(NUMBER_A)).toBe("reported");
    }, 2000);

    it("CM-5.5: a request that never finishes gives could-not-check when nothing is cached", async () => {
      arrangeHang();
      const result = await runPastTimeout([NUMBER_B]);
      expect(result.get(NUMBER_B)).toBe("could-not-check");
    }, 2000);
  });

  it("CM-6.3: a fresh cached number is not sent and an uncached one still is", async () => {
    await seedOldVerdict(NUMBER_A, "reported", 60_000);
    fetchMock.mockResolvedValue(jsonResponse([{ count: "0" }]));
    const result = await checkNumbers([NUMBER_A, NUMBER_B]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestUrl().searchParams.get("$where")).toContain("310-555-0142");
    expect(result.get(NUMBER_A)).toBe("reported");
    expect(result.get(NUMBER_B)).toBe("not-found");
  });

  it("CM-6.5: a failed lookup stores nothing", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    await checkNumbers([NUMBER_A, NUMBER_B]);
    expect(await prisma.apiCache.count()).toBe(0);
  });

  describe("CM-6.6: when the cache write fails after the service answered", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });
    it("CM-6.6: a count above 0 is still reported and nothing throws", async () => {
      const failure = new Error(`write failed for ${NUMBER_A}`);
      failure.name = "CacheWriteError";
      vi.spyOn(prisma.apiCache, "upsert").mockRejectedValue(failure);
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      fetchMock.mockResolvedValue(jsonResponse([{ count: "3" }]));
      const result = await checkNumbers([NUMBER_A]);
      expect(result.get(NUMBER_A)).toBe("reported");
      for (const args of warn.mock.calls) {
        expect(args).toHaveLength(2);
        expect(args[1]).toBe("CacheWriteError");
        expect(JSON.stringify(args)).not.toContain(NUMBER_A);
      }
    });
  });
  it("CM-6.1: a successful lookup stores one verdict per number, hashed, with no number in any column", async () => {
    fetchMock.mockImplementation(async (input: string) =>
      jsonResponse([{ count: new URL(input).searchParams.get("$where")?.includes("225-525-2587") ? "2" : "0" }]),
    );
    await checkNumbers([NUMBER_A, NUMBER_B]);
    const rows = await prisma.apiCache.findMany();
    expect(rows).toHaveLength(2);
    const byKey = new Map(rows.map((row) => [row.key, row]));
    expect(byKey.get(cacheKey("phone", NUMBER_A))?.verdict).toBe("reported");
    expect(byKey.get(cacheKey("phone", NUMBER_B))?.verdict).toBe("not-found");
    const stored = JSON.stringify(rows);
    expect(stored).not.toContain("2255252587");
    expect(stored).not.toContain("225-525-2587");
    expect(stored).not.toContain("3105550142");
  });
});
