// Validate required environment variables at startup.
// Import from here instead of reading process.env directly elsewhere.

function require(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  DATABASE_URL: require("DATABASE_URL"),
};
