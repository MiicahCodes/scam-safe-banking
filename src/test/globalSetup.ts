import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

// Runs once before all test files. Creates the test database if missing and applies the
// Prisma schema to it. Only the test database is ever touched.
export default async function setup(): Promise<void> {
  // env.ts requires DATABASE_URL, and its dynamic import avoids a failure when it is unset.
  process.env.DATABASE_URL ??= "postgresql://unused/unused";
  const { env } = await import("@/server/env");
  const { assertTestDatabaseUrl, getDatabaseName } = await import("./db");

  const testUrl = assertTestDatabaseUrl(env.TEST_DATABASE_URL);
  const name = getDatabaseName(testUrl);

  const adminUrl = new URL(testUrl);
  adminUrl.pathname = "/postgres";
  const admin = new PrismaClient({
    datasources: { db: { url: adminUrl.toString() } },
  });
  try {
    const rows = await admin.$queryRaw<{ exists: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${name}) AS "exists"`;
    if (!rows[0]?.exists) {
      // name ends in _test (asserted above); quotes are doubled for identifier safety.
      await admin.$executeRawUnsafe(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
    }
  } catch (error) {
    throw new Error(
      `Could not reach Postgres to prepare the test database. Is "docker compose up -d" running? ${String(error)}`,
    );
  } finally {
    await admin.$disconnect();
  }

  execFileSync("npx", ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"], {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: "pipe",
  });
}
