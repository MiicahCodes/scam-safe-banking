// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

// Deliberately no useTestDatabase() call: a test file that forgets it must still
// run against the test database, never the demo data.
describe("default test database", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("SS-T14.1: DATABASE_URL ends in _test with no setup call", () => {
    const name = new URL(process.env.DATABASE_URL ?? "").pathname.replace(/^\//, "");
    expect(name.endsWith("_test")).toBe(true);
  });

  it("SS-T14.1: the test URL is the DATABASE_URL with the database name swapped", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://someone:secret@db.example:6543/demo_db");
    vi.stubEnv("TEST_DATABASE_URL", "");
    vi.resetModules();
    const { env } = await import("@/server/env");
    expect(env.TEST_DATABASE_URL).toBe("postgresql://someone:secret@db.example:6543/demo_db_test");
  });

  it("SS-T14.1: env.ts has no connection string literal", () => {
    const source = readFileSync(join(process.cwd(), "src/server/env.ts"), "utf8");
    expect(source).not.toContain("postgresql://");
  });
});
