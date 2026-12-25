import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Guard: a lower run count would quietly weaken the privacy property.
describe("privacy property run count", () => {
  it("CM-3.4 / CM-9.2: the privacy property runs at least 100 times", () => {
    const file = join(process.cwd(), "src/test/message-check-privacy.test.ts");
    const source = readFileSync(file, "utf8");
    const runs = [...source.matchAll(/numRuns:\s*(\d+)/g)].map((m) => Number(m[1]));
    expect(runs.length).toBeGreaterThan(0);
    for (const n of runs) expect(n).toBeGreaterThanOrEqual(100);
  });
});
