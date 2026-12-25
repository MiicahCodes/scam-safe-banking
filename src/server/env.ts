// Validate required environment variables at startup.
// Import from here instead of reading process.env directly elsewhere.

import { deriveTestDatabaseUrl } from "./testDatabaseUrl";

function require(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const DATABASE_URL = require("DATABASE_URL");

// Only database tests read this. It is optional so the app never needs it to start.
// Derived from DATABASE_URL so credentials and host are never written in code.
export const env = {
  DATABASE_URL,
  // Stub: always off until the flag is implemented.
  DEMO_MODE: false,
  TEST_DATABASE_URL: process.env.TEST_DATABASE_URL || deriveTestDatabaseUrl(DATABASE_URL),
};
