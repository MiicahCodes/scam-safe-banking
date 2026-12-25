import { env } from "@/server/env";

// The seed and reset delete data, so database tests may only run against a database
// whose name ends in _test.
export function getDatabaseName(url: string): string {
  return new URL(url).pathname.replace(/^\//, "");
}

export function assertTestDatabaseUrl(url: string): string {
  const name = getDatabaseName(url);
  if (!name.endsWith("_test")) {
    throw new Error(
      `Refusing to run database tests against "${name}". The database name must end in _test.`,
    );
  }
  return url;
}

// Call before the first import of "@/server/db" in a database test file, so the Prisma
// client connects to the test database and never the demo database.
export function useTestDatabase(): string {
  const url = assertTestDatabaseUrl(env.TEST_DATABASE_URL);
  process.env.DATABASE_URL = url;
  return url;
}
