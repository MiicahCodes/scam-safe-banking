// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import type { PrismaClient } from "@prisma/client";
import { env } from "@/server/env";
import { checkMessage } from "@/server/messageCheck";
import { useTestDatabase } from "./db";

// env.ts reads process.env once at import, so the test sets the key on a mutable copy.
vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});

type Outcome = "success-flagged" | "success-clear" | "http-error" | "rejected";

// Words that appear in the fixed request parameters, the stored column names, or the
// verdict labels. A random word equal to one of these could not prove anything.
const RESERVED = [
  "client", "clientid", "version", "threat", "threatinfo", "types", "malware", "social", "engineering",
  "unwanted", "software", "potentially", "harmful", "application", "platform", "platformtypes", "entry",
  "entries", "harborlight", "demo", "example", "https", "http", "opendata", "resource", "select", "count",
  "caller", "advertiser", "business", "phone", "number", "content", "type", "application", "json", "google",
  "safebrowsing", "googleapis", "threatmatches", "find", "post", "verdict", "flagged", "reported", "record",
  "created", "checked", "message", "sent", "subject", "payment", "payee", "account", "status", "amount",
];
const SEED_CODE_DIGITS = new Set(["0892", "0901"]);

const word = fc
  .stringMatching(/^[a-z]{7,12}$/)
  .filter((w) => !RESERVED.some((r) => r.includes(w) || w.includes(r)));
const linkArb = fc
  .tuple(fc.integer({ min: 1, max: 999 }), fc.integer({ min: 1, max: 999 }))
  .map(([a, b]) => `http://site${a}.example/p${b}`);
const numberArb = fc
  .tuple(fc.integer({ min: 0, max: 99 }), fc.constantFrom("paren", "dash", "dot"))
  .map(([n, style]) => {
    const tail = `01${String(n).padStart(2, "0")}`;
    if (style === "paren") return { text: `(555) 555-${tail}`, digits: `555555${tail}` };
    if (style === "dash") return { text: `555-555-${tail}`, digits: `555555${tail}` };
    return { text: `555.555.${tail}`, digits: `555555${tail}` };
  });
const codeArb = fc.option(
  fc
    .integer({ min: 1000, max: 9999 })
    .map((n) => `HBL-2026-${n}`)
    .filter((c) => !SEED_CODE_DIGITS.has(c.slice(-4))),
  { nil: undefined },
);

const scenarioArb = fc.record({
  words: fc.array(word, { minLength: 8, maxLength: 20 }),
  links: fc.uniqueArray(linkArb, { maxLength: 3 }),
  numbers: fc.uniqueArray(numberArb, { maxLength: 3, selector: (n) => n.digits }),
  code: codeArb,
  outcome: fc.constantFrom<Outcome>("success-flagged", "success-clear", "http-error", "rejected"),
});

let prisma: PrismaClient;

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
});

beforeEach(async () => {
  env.GOOGLE_SAFE_BROWSING_API_KEY = "test-key-123";
});

afterAll(async () => {
  await prisma.$disconnect();
});

function stubServices(outcome: Outcome, links: string[], requests: { url: string; body: string }[]) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const body = typeof init?.body === "string" ? init.body : "";
    requests.push({ url: String(url), body });
    if (outcome === "rejected") throw new Error(`connect failed for ${url} ${body}`);
    if (outcome === "http-error") return new Response("{}", { status: 500 });
    if (String(url).includes("safebrowsing")) {
      const matches = outcome === "success-flagged" ? links.map((l) => ({ threat: { url: l } })) : [];
      return new Response(JSON.stringify(matches.length > 0 ? { matches } : {}), { status: 200 });
    }
    return new Response(JSON.stringify([{ count: outcome === "success-flagged" ? "3" : "0" }]), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
}

function spyOnConsole(): { seen: string[]; restore: () => void } {
  const seen: string[] = [];
  const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      seen.push(
        args.map((a) => (a instanceof Error ? `${a.name} ${a.message} ${a.stack}` : JSON.stringify(a) ?? String(a))).join(" "),
      );
    }),
  );
  return { seen, restore: () => spies.forEach((s) => s.mockRestore()) };
}

async function allRowsAsText(): Promise<string> {
  const tables = await prisma.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'`;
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

function expectedLinkVerdict(links: string[], outcome: Outcome) {
  if (links.length === 0) return "no-links";
  if (outcome === "success-flagged") return "flagged";
  if (outcome === "success-clear") return "not-flagged";
  return "could-not-check";
}

function expectedPhoneVerdict(count: number, outcome: Outcome) {
  if (count === 0) return "no-numbers";
  if (outcome === "success-flagged") return "reported";
  if (outcome === "success-clear") return "not-found";
  return "could-not-check";
}

const SB_FIXED = {
  client: { clientId: "harborlight-demo", clientVersion: "1.0" },
  threatInfo: {
    threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
    platformTypes: ["ANY_PLATFORM"],
    threatEntryTypes: ["URL"],
  },
};
const FCC_URL = /^https:\/\/opendata\.fcc\.gov\/resource\/3xyp-aqkj\.json\?\$select=count\(\*\)&\$where=caller_id_number='(\d{3}-\d{3}-\d{4})' OR advertiser_business_phone_number='(\d{3}-\d{3}-\d{4})'$/;

describe("message check privacy", () => {
  it(
    "CM-9.1, CM-9.2, CM-9.3: Feature: check-message, Property 1: Nothing from the message leaves the server except the links and the phone numbers",
    async () => {
      const { resetDemoData } = await import("@/server/seed");
      await fc.assert(
        fc.asyncProperty(scenarioArb, async ({ words, links, numbers, code, outcome }) => {
          await resetDemoData(prisma);
          const baseline = await allRowsAsText();
          const requests: { url: string; body: string }[] = [];
          stubServices(outcome, links, requests);
          const { seen, restore } = spyOnConsole();
          const pieces = [...words.slice(0, 4), ...links, ...words.slice(4), ...numbers.map((n) => n.text)];
          const message = pieces.join(" ") + ".";
          let result;
          try {
            result = await checkMessage({ code, message });
          } finally {
            restore();
            vi.unstubAllGlobals();
          }
          const forbidden = [...words, ...(code ? [code.toLowerCase()] : [])];

          // The verdicts show the stubbed outcome reached the answer.
          expect(result.linkVerdict).toBe(expectedLinkVerdict(links, outcome));
          expect(result.phoneVerdict).toBe(expectedPhoneVerdict(numbers.length, outcome));
          expect(result.codeVerdict).toBe(code ? "no-record" : "no-code");

          // (a) Requests hold only the links, formatted numbers, and fixed parameters.
          const sbRequests = requests.filter((r) => r.url.includes("safebrowsing"));
          const fccRequests = requests.filter((r) => r.url.includes("opendata.fcc.gov"));
          expect(sbRequests.length).toBe(links.length > 0 ? 1 : 0);
          expect(fccRequests.length).toBe(numbers.length);
          expect(requests.length).toBe(sbRequests.length + fccRequests.length);
          for (const r of sbRequests) {
            const body = JSON.parse(r.body) as { client: unknown; threatInfo: { threatEntries: { url: string }[] } };
            const { threatEntries, ...threatInfo } = body.threatInfo;
            expect({ client: body.client, threatInfo }).toEqual(SB_FIXED);
            expect(threatEntries.map((e) => e.url).sort()).toEqual([...links].sort());
          }
          const formatted = numbers.map((n) => `${n.digits.slice(0, 3)}-${n.digits.slice(3, 6)}-${n.digits.slice(6)}`);
          const seenNumbers: string[] = [];
          for (const r of fccRequests) {
            const match = FCC_URL.exec(decodeURIComponent(r.url.replace(/\+/g, " ")));
            expect(match).not.toBeNull();
            expect(match?.[1]).toBe(match?.[2]);
            seenNumbers.push(match?.[1] ?? "");
          }
          expect(seenNumbers.sort()).toEqual([...formatted].sort());
          const requestText = requests.map((r) => `${r.url} ${r.body}`).join("\n").toLowerCase();
          for (const secret of forbidden) expect(requestText).not.toContain(secret);

          // (b) The console never sees the words, links, numbers, or code.
          const consoleText = seen.join("\n").toLowerCase();
          const consoleSecrets = [
            ...forbidden,
            ...links,
            ...numbers.flatMap((n) => [n.text, n.digits]),
            ...formatted,
          ];
          for (const secret of consoleSecrets) expect(consoleText).not.toContain(secret.toLowerCase());

          // (c) No stored row holds the words or the code. Words already in the seed rows are skipped.
          const rows = await allRowsAsText();
          for (const secret of forbidden) {
            if (!baseline.includes(secret)) expect(rows).not.toContain(secret);
          }
        }),
        { numRuns: 100 },
      );
    },
    240_000,
  );
});
