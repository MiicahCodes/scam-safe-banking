// @vitest-environment node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const LIVE_FILE = "src/test/live-checks.test.ts";

describe("CM-16.5: the live check stays out of the normal suite", () => {
  it("CM-16.5: the live file is guarded by skipIf on RUN_LIVE_CHECKS", () => {
    const source = readFileSync(LIVE_FILE, "utf8");
    expect(source).toContain('describe.skipIf(process.env.RUN_LIVE_CHECKS !== "true")');
  });

  it("CM-16.5: running the live file without the variable skips it and makes no FCC call", () => {
    const env = { ...process.env };
    delete env.RUN_LIVE_CHECKS;
    const result = spawnSync("npx", ["vitest", "run", LIVE_FILE], {
      env,
      encoding: "utf8",
      timeout: 60_000,
    });
    const output = `${result.stdout}${result.stderr}`;
    expect(result.status).toBe(0);
    expect(output).toContain("skipped");
    expect(output).not.toMatch(/\bpassed\b/);
  }, 70_000);
});
