import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Vitest does not read .env. Load it without overriding variables already set, so
// src/server/env.ts validates the same way as in the app.
for (const [key, value] of Object.entries(loadEnv("test", process.cwd(), ""))) {
  process.env[key] ??= value;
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
