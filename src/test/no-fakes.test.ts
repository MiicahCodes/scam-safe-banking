// @vitest-environment node
import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SRC = join(process.cwd(), "src");
const THIS_FILE = join(SRC, "test", "no-fakes.test.ts");
const PROTOTYPE_DATA = join(SRC, "lib", "prototypeData.ts");

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const FILES = listFiles(SRC)
  .filter((f) => /\.(ts|tsx)$/.test(f) && f !== THIS_FILE)
  .map((f) => ({ path: relative(SRC, f).split(sep).join("/"), full: f, text: readFileSync(f, "utf8") }));

function filesMentioning(word: string): string[] {
  const pattern = new RegExp(`\\b${word}\\b`);
  return FILES.filter((f) => pattern.test(f.text)).map((f) => f.path);
}

function isTestFile(path: string): boolean {
  return path.startsWith("test/");
}

describe("removal of browser fakes", () => {
  it("CM-14.1: src/lib/fakeDecisions.ts does not exist", () => {
    expect(existsSync(join(SRC, "lib", "fakeDecisions.ts"))).toBe(false);
  });

  it("CM-14.1: nothing under src mentions fakeMessageCheck", () => {
    expect(filesMentioning("fakeMessageCheck")).toEqual([]);
  });

  it("CM-14.2: nothing under src mentions SENT_MESSAGES", () => {
    expect(filesMentioning("SENT_MESSAGES")).toEqual([]);
  });

  it("CM-14.2: nothing under src mentions SEEDED_BAD_URL", () => {
    expect(filesMentioning("SEEDED_BAD_URL")).toEqual([]);
  });

  it("CM-14.2: prototypeData.ts exports nothing that no other file imports", () => {
    if (!existsSync(PROTOTYPE_DATA)) return;
    const source = readFileSync(PROTOTYPE_DATA, "utf8");
    const names = [...source.matchAll(/^export\s+(?:const|function|interface|type|class)\s+(\w+)/gm)].map(
      (m) => m[1],
    );
    const consumers = FILES.filter((f) => f.full !== PROTOTYPE_DATA && !isTestFile(f.path));
    const unused = names.filter((name) => {
      const pattern = new RegExp(`\\b${name}\\b`);
      return !consumers.some((f) => pattern.test(f.text));
    });
    expect(unused).toEqual([]);
  });

  it("CM-14.3: isSuspiciousResult has exactly one definition under src", () => {
    const definition = /(?:function\s+isSuspiciousResult\b|(?:const|let|var)\s+isSuspiciousResult\b)/g;
    const count = FILES.reduce((n, f) => n + (f.text.match(definition)?.length ?? 0), 0);
    expect(count).toBe(1);
  });
});
