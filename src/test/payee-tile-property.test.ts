import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { payeeTileInitials } from "@/lib/initials";

const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Letters first, then an optional trailing "." so words like "Dr." occur.
const word = fc
  .tuple(
    fc.array(fc.constantFrom(...LETTERS), { minLength: 1, maxLength: 12 }),
    fc.constantFrom("", "", "."),
  )
  .map(([letters, dot]) => letters.join("") + dot);
const gap = fc.integer({ min: 1, max: 4 }).map((count) => " ".repeat(count));
const padding = fc.integer({ min: 0, max: 3 }).map((count) => " ".repeat(count));

const payeeName = fc
  .tuple(
    padding,
    fc.array(fc.tuple(word, gap), { minLength: 1, maxLength: 5 }),
    padding,
  )
  .map(([lead, parts, trail]) => {
    const words = parts.map(([w]) => w);
    const joined = parts
      .map(([w, g], index) => (index < parts.length - 1 ? w + g : w))
      .join("");
    return { name: lead + joined + trail, words };
  });

describe("payeeTileInitials property", () => {
  // Feature: polish-and-docs, Property 2: Payee tiles use at most two uppercase letters from the name
  it("PD-3.4 Feature: polish-and-docs, Property 2: Payee tiles use at most two uppercase letters from the name", async () => {
    await fc.assert(
      fc.asyncProperty(payeeName, async ({ name, words }) => {
        const letters = (w: string) => w.replace(/[^A-Za-z]/g, "");
        const expected =
          words.length > 1
            ? (letters(words[0])[0] + letters(words[1])[0]).toUpperCase()
            : letters(words[0]).slice(0, 2).toUpperCase();
        const result = payeeTileInitials(name);
        expect(result).toMatch(/^[A-Z]{1,2}$/);
        expect(result).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
});
