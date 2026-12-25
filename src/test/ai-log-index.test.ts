// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it, expect } from "vitest";

const LOG_DIR = join(process.cwd(), "docs", "ai-log");
const INDEX_PATH = join(LOG_DIR, "README.md");

function readIndex(): string {
  if (!existsSync(INDEX_PATH)) {
    throw new Error("docs/ai-log/README.md does not exist");
  }
  return readFileSync(INDEX_PATH, "utf8");
}

function logFiles(): string[] {
  return readdirSync(LOG_DIR)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort();
}

/** Link targets from markdown links, without anchors. External and anchor-only links are left out. */
function relativeLinks(markdown: string): string[] {
  const targets: string[] = [];
  for (const match of markdown.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = match[1].split("#")[0];
    if (target === "" || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    targets.push(target);
  }
  return targets;
}

describe("AI log index", () => {
  it("PD-17.1: docs/ai-log/README.md exists", () => {
    expect(existsSync(INDEX_PATH)).toBe(true);
  });

  it("PD-17.3: links every dated log file with a relative link", () => {
    const targets = relativeLinks(readIndex()).map((t) => t.replace(/^\.\//, ""));
    const files = logFiles();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(targets, `${file} is not linked`).toContain(file);
    }
  });

  it("PD-17.3: every relative link points to a file that exists", () => {
    const targets = relativeLinks(readIndex());
    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) {
      expect(existsSync(join(dirname(INDEX_PATH), target)), `${target} does not exist`).toBe(true);
    }
  });

  it("PD-17.1: lists the log files in date order", () => {
    const linked = relativeLinks(readIndex())
      .map((t) => t.replace(/^\.\//, ""))
      .filter((t) => logFiles().includes(t));
    expect(linked).toEqual([...linked].sort());
    expect(linked).toEqual(logFiles());
  });

  it("PD-17.2: says a hook makes the log and some prompts were added by hand", () => {
    const text = readIndex().toLowerCase();
    expect(text).toMatch(/\bhook\b/);
    expect(text).toMatch(/by hand/);
    expect(text).toMatch(/did not run|didn't run/);
  });
});
