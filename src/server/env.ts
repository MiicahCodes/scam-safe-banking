// Validate required environment variables at startup.
// Import from here instead of reading process.env directly elsewhere.

function require(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

// Only database tests read this. It is optional so the app never needs it to start.
export const DEFAULT_TEST_DATABASE_URL =
  "postgresql://scamsafe:scamsafe@localhost:5433/scamsafe_test";

export const env = {
  DATABASE_URL: require("DATABASE_URL"),
  TEST_DATABASE_URL: process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL,
};
