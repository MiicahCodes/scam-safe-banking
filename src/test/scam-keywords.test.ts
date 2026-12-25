// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { env } from "@/server/env";
import { SCAM_KEYWORDS, findScamKeywords } from "@/server/scamKeywords";
import { describeScamKeywords } from "@/lib/messageFindingText";
import { isSuspiciousResult } from "@/lib/isSuspiciousResult";
import { holdDecision } from "@/server/holdDecision";
import { getMessageCheck } from "@/server/messageCheck";
import type { Answers } from "@/types/payment";
import { useTestDatabase } from "./db";

vi.mock("@/server/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/env")>();
  return { env: { ...original.env } };
});

const WORDS = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];
const SRC = path.resolve(__dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "test" ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe("CM-15.1: finding scam words", () => {
  it("CM-15.1: the shared list holds the six words", () => {
    expect([...SCAM_KEYWORDS].sort()).toEqual([...WORDS].sort());
  });

  for (const word of WORDS) {
    for (const [name, text] of [
      ["lower case", word],
      ["upper case", word.toUpperCase()],
      ["mixed case", word.replace(/(^|\s)(\w)/g, (_m, a: string, b: string) => a + b.toUpperCase())],
    ] as const) {
      it(`CM-15.1: finds "${word}" in ${name}`, () => {
        expect(findScamKeywords(`Please send ${text} today`)).toEqual([word]);
      });
    }
  }

  it("CM-15.1: finds several words and no others", () => {
    expect(findScamKeywords("URGENT: buy Bitcoin").sort()).toEqual(["bitcoin", "urgent"]);
  });

  it("CM-15.1: finds nothing in clean text", () => {
    expect(findScamKeywords("Your statement is ready.")).toEqual([]);
  });

  it("CM-15.1: finds nothing in empty text", () => {
    expect(findScamKeywords("")).toEqual([]);
  });
});

describe("CM-15.2: one definition of the list", () => {
  it("CM-15.2: no other file under src defines the words as a list", () => {
    const definers = sourceFiles(SRC).filter((file) => {
      const text = readFileSync(file, "utf8");
      const quoted = WORDS.filter((w) => new RegExp(`["'\`]${w}["'\`]`, "i").test(text));
      return quoted.length >= 2;
    });
    expect(definers.map((f) => path.relative(SRC, f))).toEqual(["server/scamKeywords.ts"]);
  });

  it("CM-15.2: pauseRule.ts imports the shared list", () => {
    const text = readFileSync(path.join(SRC, "server/pauseRule.ts"), "utf8");
    expect(text).toMatch(/import\s*\{[^}]*SCAM_KEYWORDS[^}]*\}\s*from\s*["'][^"']*scamKeywords["']/);
  });
});

describe("CM-15.7: scam words never change the verdict", () => {
  const ALL_NO: Answers = {
    "contacted-first": "no",
    pressured: "no",
    secret: "no",
    "gift-cards-or-crypto": "no",
  };
  const base = { id: "c1", codeVerdict: "sent", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" } as const;

  it("CM-15.7: a sent code with scam words is not suspicious", () => {
    expect(isSuspiciousResult({ ...base, scamKeywords: ["gift card", "urgent"] })).toBe(false);
  });

  it("CM-15.7: the hold decision is the same with and without scam words", () => {
    const withWords = { ...base, scamKeywords: ["crypto"] };
    expect(holdDecision(ALL_NO, withWords)).toEqual(holdDecision(ALL_NO, base));
    expect(holdDecision(ALL_NO, withWords)).toEqual({ outcome: "proceed", reason: null });
  });

  it("CM-15.7: a suspicious message stays suspicious with scam words", () => {
    expect(isSuspiciousResult({ ...base, codeVerdict: "no-record", scamKeywords: ["urgent"] })).toBe(true);
  });
});

describe("CM-15.8: the notes never say she is being scammed", () => {
  it("CM-15.8: no note text contains the word scam in any case", () => {
    const notes = describeScamKeywords(WORDS);
    expect(notes.length).toBe(2);
    for (const note of notes) expect(note.text).not.toMatch(/scam/i);
  });
});

describe("CM-15.3: the check route", () => {
  let prisma: PrismaClient;
  let route: typeof import("@/app/api/message-checks/route");

  beforeAll(async () => {
    useTestDatabase();
    ({ prisma } = await import("@/server/db"));
    route = await import("@/app/api/message-checks/route");
  });
  beforeEach(async () => {
    const { resetDemoData } = await import("@/server/seed");
    await resetDemoData(prisma);
    env.GOOGLE_SAFE_BROWSING_API_KEY = "test-key-123";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({}), { status: 200 })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function check(code: string, message: string) {
    const response = await route.POST(
      new Request("http://localhost/api/message-checks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, message }),
      }),
    );
    const json = (await response.json()) as { check: Record<string, unknown> };
    return json.check;
  }

  it("CM-15.3: returns the scam words found, in list form, with a sent code", async () => {
    const result = await check("HBL-2026-0892", "URGENT: pay with a Gift Card or Bitcoin");
    expect([...(result.scamKeywords as string[])].sort()).toEqual(["bitcoin", "gift card", "urgent"]);
  });

  it("CM-15.3: returns only words from the list, never message text", async () => {
    const result = await check("", "Zebra-quartz-77 act urgent, send crypto to Alex");
    const found = result.scamKeywords as string[];
    expect(found.length).toBeGreaterThan(0);
    for (const word of found) expect(SCAM_KEYWORDS).toContain(word);
    expect(JSON.stringify(result).toLowerCase()).not.toContain("zebra");
  });

  it("CM-15.3: returns an empty list when the message has none", async () => {
    const result = await check("", "Your statement is ready.");
    expect(result.scamKeywords).toEqual([]);
  });

  it("CM-15.3: does not store the words, and getMessageCheck does not return them", async () => {
    const result = await check("HBL-2026-0892", "urgent gift card");
    expect([...(result.scamKeywords as string[])].sort()).toEqual(["gift card", "urgent"]);
    const saved = await getMessageCheck(result.id as string);
    expect(saved).not.toBeNull();
    expect(saved).not.toHaveProperty("scamKeywords");
    const columns = await prisma.$queryRaw<{ table_name: string; column_name: string }[]>`
      SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = current_schema()`;
    expect(columns.filter((c) => /scam|keyword/i.test(`${c.table_name} ${c.column_name}`))).toEqual([]);
    const rows = await prisma.$queryRaw<{ row: string }[]>`SELECT row_to_json(t)::text AS row FROM "MessageCheck" t`;
    expect(rows.map((r) => r.row).join("\n").toLowerCase()).not.toMatch(/gift card|urgent/);
  });
});
