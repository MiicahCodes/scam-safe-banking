// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LARGE_NEW_PAYEE_AMOUNT_CENTS } from "../lib/limits";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";

const ROOT = process.cwd();
const README = readFileSync(path.join(ROOT, "README.md"), "utf8");
const SEED_SOURCE = readFileSync(path.join(ROOT, "src", "server", "seed.ts"), "utf8");

type Heading = { level: number; text: string; line: number };

// Headings inside code fences (shell comments such as "# install") are not headings.
function findHeadings(markdown: string): Heading[] {
  const found: Heading[] = [];
  let inFence = false;
  markdown.split("\n").forEach((line, index) => {
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      return;
    }
    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!inFence && match) found.push({ level: match[1].length, text: match[2], line: index });
  });
  return found;
}

const HEADINGS = findHeadings(README);
const LINES = README.split("\n");

/** The text under a heading, up to the next heading of the same or a higher level. */
function sectionOf(title: string, level: number): string | undefined {
  const start = HEADINGS.find((h) => h.level === level && h.text === title);
  if (!start) return undefined;
  const end = HEADINGS.find((h) => h.line > start.line && h.level <= level);
  return LINES.slice(start.line + 1, end ? end.line : LINES.length).join("\n");
}

function subHeadingsOf(title: string, level: number): string[] {
  const start = HEADINGS.find((h) => h.level === level && h.text === title);
  if (!start) return [];
  const end = HEADINGS.find((h) => h.line > start.line && h.level <= level);
  return HEADINGS.filter(
    (h) => h.line > start.line && (!end || h.line < end.line) && h.level > level,
  ).map((h) => h.text);
}

function seedPayees(): { name: string; amountCents: number }[] {
  const pattern = /name:\s*"([^"]+)",\s*amountCents:\s*([\d_]+)/g;
  return [...SEED_SOURCE.matchAll(pattern)].map((m) => ({
    name: m[1],
    amountCents: Number(m[2].replace(/_/g, "")),
  }));
}

function seedBalanceCents(): number {
  const match = /balanceCents:\s*([\d_]+)/.exec(SEED_SOURCE);
  return match ? Number(match[1].replace(/_/g, "")) : 0;
}

function relativeLinkTargets(markdown: string): string[] {
  const targets = [...markdown.matchAll(/\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)].map((m) => m[1]);
  return targets
    .filter((t) => !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(t))
    .map((t) => t.split("#")[0])
    .filter((t) => t !== "");
}

describe("README structure", () => {
  it("PD-16.1: has the five main headings in order, then AI tools last", () => {
    const main = HEADINGS.filter((h) => h.level === 2).map((h) => h.text);
    expect(main).toEqual([
      "What and why",
      "APIs and how they help",
      "Run it locally",
      "Product decisions",
      "What I'd change with more time",
      "AI tools",
    ]);
  });

  it("PD-16.3: the APIs section names both APIs and the could-not-check fallback", () => {
    const section = sectionOf("APIs and how they help", 2);
    expect(section, "APIs section is missing").toBeDefined();
    expect(section).toMatch(/Google Safe Browsing/);
    expect(section).toMatch(/FCC/);
    expect(section).toMatch(/could not (be )?check(ed)?|no key|without a key/i);
  });

  it("PD-16.4: Run it locally starts with the live link", () => {
    const section = sectionOf("Run it locally", 2);
    expect(section, "Run it locally section is missing").toBeDefined();
    const firstContent = (section ?? "").split("\n").find((l) => l.trim() !== "" && !/^#{1,6}\s/.test(l));
    expect(firstContent).toBeDefined();
    expect(firstContent).toContain("https://scam-safe-banking.vercel.app");
    expect(firstContent).toMatch(/\]\(https:\/\/scam-safe-banking\.vercel\.app\/?\)|^\s*<?https:\/\/scam-safe-banking\.vercel\.app/);
  });

  it("PD-16.7: Product decisions has both sub-headings with working links", () => {
    expect(subHeadingsOf("Product decisions", 2)).toEqual(
      expect.arrayContaining(["How I worked with Kiro", "Specs, AI log, and tests"]),
    );
    const targets = relativeLinkTargets(sectionOf("Product decisions", 2) ?? "").map((t) =>
      t.replace(/^\.\//, "").replace(/\/$/, ""),
    );
    expect(targets).toEqual(
      expect.arrayContaining([".kiro/specs", "docs/ai-log", "src/test", "docs/decisions.md"]),
    );
  });

  it("PD-16.8: What I'd change with more time has a Known gaps sub-heading", () => {
    expect(subHeadingsOf("What I'd change with more time", 2)).toContain("Known gaps");
  });

  it("PD-16.9: AI tools is last and holds only a placeholder note", () => {
    const last = HEADINGS[HEADINGS.length - 1];
    expect(last?.text).toBe("AI tools");
    expect(last?.level).toBe(2);
    const body = (sectionOf("AI tools", 2) ?? "").trim();
    expect(body).not.toBe("");
    const paragraphs = body.split(/\n\s*\n/).filter((p) => p.trim() !== "");
    expect(paragraphs).toHaveLength(1);
    expect(body).toMatch(/placeholder|to be filled|fill (this )?in|add .* here|TODO/i);
    expect(HEADINGS.filter((h) => h.line > (last?.line ?? 0))).toHaveLength(0);
  });
});

describe("README links", () => {
  it("PD-16.10: every relative link points to a file or folder that exists", () => {
    const missing = relativeLinkTargets(README).filter(
      (target) => !existsSync(path.join(ROOT, decodeURIComponent(target))),
    );
    expect(missing).toEqual([]);
  });

  it("PD-16.10: the links the README must have exist in this repository", () => {
    for (const target of [".kiro/specs", "docs/ai-log", "src/test", "docs/decisions.md"]) {
      expect(existsSync(path.join(ROOT, target)), target).toBe(true);
    }
  });
});

describe("README Try it scenarios", () => {
  const section = sectionOf("Try it", 3) ?? sectionOf("Try it", 4);
  const payees = seedPayees();
  const labels = SAMPLE_MESSAGES.map((s) => s.label);
  const thresholdDollars = LARGE_NEW_PAYEE_AMOUNT_CENTS / 100;

  it("PD-16.6: Try it is a sub-section of Run it locally", () => {
    expect(subHeadingsOf("Run it locally", 2)).toContain("Try it");
    expect(section).toBeDefined();
  });

  it("PD-16.6: the seed has the payees the test relies on", () => {
    expect(payees.map((p) => p.name)).toEqual(["Water Board", "Dr. Patel", "Corner Deli"]);
  });

  it("PD-16.6: every bold or backticked name is a seed payee, a sample label, or a known term", () => {
    const text = section ?? "";
    const tokens = [...text.matchAll(/\*\*([^*]+)\*\*|`([^`]+)`/g)].map((m) => (m[1] ?? m[2]).trim());
    const knownTerms = [
      "someone new",
      "Reset demo",
      "Send money",
      "Check a message",
      "Continue",
      "Release anyway",
      "Cancel payment",
      "Call us first",
      "Review payment",
      "Held",
      "Sent",
      "Try a sample",
    ];
    const allowed = [...payees.map((p) => p.name), ...labels, ...knownTerms];
    const scamWords = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];
    const unknown = tokens.filter(
      (t) =>
        !allowed.includes(t) &&
        !/^(npm|npx)\s/.test(t) &&
        !/^\$[\d,.]+$/.test(t) &&
        !scamWords.includes(t.toLowerCase()),
    );
    expect(unknown).toEqual([]);
  });

  it("PD-16.6: a payee is named, and someone new is used for the paused scenario", () => {
    const text = section ?? "";
    expect(payees.some((p) => text.includes(p.name))).toBe(true);
    expect(text).toContain("someone new");
  });

  it("PD-16.6: all three sample labels are mentioned", () => {
    const text = section ?? "";
    for (const label of labels) expect(text, label).toContain(label);
  });

  it("PD-16.6: every dollar amount fits the seed amounts, the balance, or the $500 rule", () => {
    const text = section ?? "";
    const amounts = [...text.matchAll(/\$([\d,]+(?:\.\d{2})?)/g)].map((m) => Number(m[1].replace(/,/g, "")));
    expect(amounts.length).toBeGreaterThan(0);
    const seedDollars = payees.map((p) => p.amountCents / 100);
    const balance = seedBalanceCents() / 100;
    for (const amount of amounts) {
      expect(amount).toBeGreaterThan(0);
      expect(amount <= balance, `$${amount} is more than the balance`).toBe(true);
      const matchesSeed = seedDollars.includes(amount) || amount === balance;
      const isThreshold = amount === thresholdDollars;
      // Any other amount is fine only when the line says which side of the rule it is on.
      if (!matchesSeed && !isThreshold) {
        const line = text.split("\n").find((l) => l.includes(`$${amount.toLocaleString("en-US")}`) || l.includes(`$${amount}`)) ?? "";
        const pausedLine = /paus|held|hold/i.test(line);
        const straightLine = /straight through|goes through|sent right away|no pause/i.test(line);
        expect(pausedLine || straightLine, `$${amount}: line should say paused or straight through`).toBe(true);
        if (pausedLine && /someone new/.test(line)) expect(amount).toBeGreaterThanOrEqual(thresholdDollars);
        if (straightLine && /someone new/.test(line)) expect(amount).toBeLessThan(thresholdDollars);
      }
    }
  });

  it("PD-16.6: the paused-to-someone-new scenario uses an amount at or over the $500 rule", () => {
    const lines = (section ?? "").split("\n").filter((l) => /someone new/.test(l) && /paus|held|hold/i.test(l));
    expect(lines.length).toBeGreaterThan(0);
    const amounts = lines.flatMap((l) => [...l.matchAll(/\$([\d,]+(?:\.\d{2})?)/g)].map((m) => Number(m[1].replace(/,/g, ""))));
    expect(amounts.length).toBeGreaterThan(0);
    for (const amount of amounts) expect(amount).toBeGreaterThanOrEqual(thresholdDollars);
  });

  it("PD-16.6: the live reported-number and Reset demo scenarios are present", () => {
    const text = section ?? "";
    expect(text).toContain("npm run demo:reported-number");
    expect(text).toContain("Reset demo");
  });
});

describe("README keeps the existing information", () => {
  it("PD-16.11: Demo mode information is still present", () => {
    expect(README).toContain("DEMO_MODE");
    expect(README).toMatch(/Reset demo/);
  });

  it("PD-16.11: Check a message information is still present", () => {
    expect(README).toContain("demo:reported-number");
    expect(README).toContain("RUN_LIVE_CHECKS");
    expect(README).toContain("GOOGLE_SAFE_BROWSING_API_KEY");
  });

  it("PD-16.11: Deploy information is still present, under Run it locally", () => {
    const section = sectionOf("Run it locally", 2) ?? "";
    expect(section).toContain("prisma db push");
    expect(section).toContain("db:seed");
    expect(section).toContain("GOOGLE_SAFE_BROWSING_API_KEY");
    expect(section).toContain("DEMO_MODE");
  });
});
