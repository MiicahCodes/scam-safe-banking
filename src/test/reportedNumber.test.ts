// @vitest-environment node
import fs from "node:fs";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findReportedDemoNumber } from "@/server/reportedNumber";
import { run } from "../../scripts/demoReportedNumber";

const ENDPOINT = "https://opendata.fcc.gov/resource/3xyp-aqkj.json";
const DAY_MS = 86_400_000;
const NOW = new Date("2026-06-15T12:00:00.000Z");
const GOOD = [{ caller_id_number: "888-555-0100", count: "41" }];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function stubFetch(response: Response | Error) {
  return vi.fn(async (...args: Parameters<typeof fetch>) => {
    void args;
    if (response instanceof Error) throw response;
    return response;
  });
}

function requestUrl(mock: ReturnType<typeof stubFetch>): URL {
  const input = mock.mock.calls[0][0];
  return new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("findReportedDemoNumber", () => {
  it("CM-16.1: asks the FCC endpoint for the most-complained toll-free number", async () => {
    const fetchFn = stubFetch(jsonResponse(GOOD));
    await findReportedDemoNumber(fetchFn as unknown as typeof fetch);

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const url = requestUrl(fetchFn);
    expect(`${url.origin}${url.pathname}`).toBe(ENDPOINT);
    expect(url.searchParams.get("$select")).toBe("caller_id_number,count(*)");
    expect(url.searchParams.get("$group")).toBe("caller_id_number");
    expect(url.searchParams.get("$order")).toBe("count DESC");
    expect(url.searchParams.get("$limit")).toBe("1");
  });

  it("CM-16.1: limits to toll-free area codes and the last 30 days", async () => {
    const fetchFn = stubFetch(jsonResponse(GOOD));
    await findReportedDemoNumber(fetchFn as unknown as typeof fetch);

    const where = requestUrl(fetchFn).searchParams.get("$where") ?? "";
    expect(where).toContain("ticket_created");
    expect(where).toContain("caller_id_number");
    for (const code of ["800", "833", "844", "855", "866", "877", "888"]) {
      expect(where).toContain(code);
    }
    const date = /\d{4}-\d{2}-\d{2}(T[\d:.]+)?/.exec(where)?.[0];
    expect(date).toBeDefined();
    const daysAgo = (NOW.getTime() - new Date(`${date}${date?.includes("T") ? "Z" : "T00:00:00Z"}`).getTime()) / DAY_MS;
    expect(daysAgo).toBeGreaterThanOrEqual(29);
    expect(daysAgo).toBeLessThanOrEqual(31);
  });

  it("CM-16.1: sends no api key", async () => {
    const fetchFn = stubFetch(jsonResponse(GOOD));
    await findReportedDemoNumber(fetchFn as unknown as typeof fetch);

    const url = requestUrl(fetchFn);
    expect(url.search.toLowerCase()).not.toMatch(/key|token/);
    const init = fetchFn.mock.calls[0][1];
    const headers = JSON.stringify(init?.headers ?? {}).toLowerCase();
    expect(headers).not.toMatch(/key|token|authorization/);
  });

  it("CM-16.1: returns the number from the response", async () => {
    const fetchFn = stubFetch(jsonResponse(GOOD));
    await expect(findReportedDemoNumber(fetchFn as unknown as typeof fetch)).resolves.toBe("888-555-0100");
  });

  it("CM-16.2: writes no file", async () => {
    const writes = [
      vi.spyOn(fs, "writeFile"),
      vi.spyOn(fs, "writeFileSync"),
      vi.spyOn(fs, "appendFile"),
      vi.spyOn(fs, "appendFileSync"),
      vi.spyOn(fs, "createWriteStream"),
      vi.spyOn(fs.promises, "writeFile"),
      vi.spyOn(fs.promises, "appendFile"),
    ];
    await findReportedDemoNumber(stubFetch(jsonResponse(GOOD)) as unknown as typeof fetch);
    for (const spy of writes) expect(spy).not.toHaveBeenCalled();
  });

  it("CM-16.2: the helper source does not import the database", () => {
    const source = readFileSync("src/server/reportedNumber.ts", "utf8");
    expect(source).not.toMatch(/from\s+["'][^"']*(db|prisma)/i);
    expect(source).not.toContain("@/");
  });

  it("CM-16.3: returns null when fetch rejects", async () => {
    const fetchFn = stubFetch(new Error("network down"));
    await expect(findReportedDemoNumber(fetchFn as unknown as typeof fetch)).resolves.toBeNull();
  });

  it("CM-16.3: returns null on HTTP 500", async () => {
    const fetchFn = stubFetch(jsonResponse(GOOD, 500));
    await expect(findReportedDemoNumber(fetchFn as unknown as typeof fetch)).resolves.toBeNull();
  });

  it("CM-16.3: returns null when the body is unreadable", async () => {
    const fetchFn = stubFetch(new Response("<html>not json", { status: 200 }));
    await expect(findReportedDemoNumber(fetchFn as unknown as typeof fetch)).resolves.toBeNull();
  });

  it("CM-16.3: returns null for an empty list", async () => {
    const fetchFn = stubFetch(jsonResponse([]));
    await expect(findReportedDemoNumber(fetchFn as unknown as typeof fetch)).resolves.toBeNull();
  });

  it.each(["None", "", "8885550100", "888-555-01000"])(
    "CM-16.3: returns null when the value is %j, not NNN-NNN-NNNN",
    async (value) => {
      const fetchFn = stubFetch(jsonResponse([{ caller_id_number: value, count: "3" }]));
      await expect(findReportedDemoNumber(fetchFn as unknown as typeof fetch)).resolves.toBeNull();
    },
  );
});

describe("demo number script run()", () => {
  it("CM-16.1: prints the number and one example message containing it, and returns 0", async () => {
    const lines: string[] = [];
    const code = await run(stubFetch(jsonResponse(GOOD)) as unknown as typeof fetch, (line) => lines.push(line));

    expect(code).toBe(0);
    const output = lines.join("\n");
    expect(output).toContain("888-555-0100");
    const messageLines = lines.filter((line) => line.includes("888-555-0100"));
    expect(messageLines.length).toBeGreaterThanOrEqual(2);
  });

  it("CM-16.2: prints only through the print function and writes no file", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const writes = [vi.spyOn(fs, "writeFileSync"), vi.spyOn(fs, "appendFileSync"), vi.spyOn(fs.promises, "writeFile")];

    await run(stubFetch(jsonResponse(GOOD)) as unknown as typeof fetch, () => {});

    expect(log).not.toHaveBeenCalled();
    expect(stdout).not.toHaveBeenCalled();
    for (const spy of writes) expect(spy).not.toHaveBeenCalled();
  });

  it("CM-16.3: prints a plain message and returns a non-zero code when no number is found", async () => {
    const lines: string[] = [];
    const code = await run(stubFetch(new Error("network down")) as unknown as typeof fetch, (line) => lines.push(line));

    expect(code).not.toBe(0);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join("\n")).not.toMatch(/\d{3}-\d{3}-\d{4}|Error:|at .*\.ts/);
  });

  it("CM-16.3: returns a non-zero code for an empty list", async () => {
    const lines: string[] = [];
    const code = await run(stubFetch(jsonResponse([])) as unknown as typeof fetch, (line) => lines.push(line));
    expect(code).not.toBe(0);
    expect(lines.length).toBeGreaterThan(0);
  });

  it("CM-16.1: importing the script does not run it", () => {
    const source = readFileSync("scripts/demoReportedNumber.ts", "utf8");
    expect(source).toContain("export async function run");
  });
});
