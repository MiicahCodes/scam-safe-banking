import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { deriveTestDatabaseUrl } from "./src/server/testDatabaseUrl";

// Vitest does not read .env. Load it without overriding variables already set, so
// src/server/env.ts validates the same way as in the app.
for (const [key, value] of Object.entries(loadEnv("test", process.cwd(), ""))) {
  process.env[key] ??= value;
}

// Point the whole run at the test database, so a test that forgets useTestDatabase()
// can never touch the demo data. An explicit TEST_DATABASE_URL wins.
if (process.env.DATABASE_URL) {
  process.env.TEST_DATABASE_URL ||= deriveTestDatabaseUrl(process.env.DATABASE_URL);
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    globalSetup: ["./src/test/globalSetup.ts"],
    // Database test files share one test database and reset it, so files must not run at the same time.
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": new URL("src", import.meta.url).pathname,
    },
  },
});
