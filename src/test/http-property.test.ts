// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import { withErrorHandling } from "../server/http";

describe("withErrorHandling properties", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Feature: safe-send-backend, Property 2: Unexpected errors never leak
  it("SS-9.7: Feature: safe-send-backend, Property 2: Unexpected errors never leak", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 8, maxLength: 80 }),
        fc.string({ minLength: 8, maxLength: 200 }),
        async (message, stack) => {
          const error = new Error(message);
          error.stack = stack;

          const response = await withErrorHandling(async () => {
            throw error;
          });
          const text = await response.text();

          expect(response.status).toBe(500);
          expect(JSON.parse(text)).toEqual({
            error: { code: "server-error", message: "Something went wrong. Please try again." },
          });
          expect(text).not.toContain(message);
          expect(text).not.toContain(stack);
        },
      ),
      { numRuns: 100 },
    );
  });
});
