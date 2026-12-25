import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ownerInitials } from "@/lib/initials";

const word = fc
  .array(
    fc.constantFrom(..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"),
    { minLength: 1, maxLength: 12 },
  )
  .map((letters) => letters.join(""));
const spaces = fc
  .integer({ min: 1, max: 4 })
  .map((count) => " ".repeat(count));
const padding = fc.integer({ min: 0, max: 3 }).map((count) => " ".repeat(count));

const spacedName = fc
  .tuple(
    padding,
    fc.array(fc.tuple(word, spaces), { minLength: 1, maxLength: 5 }),
    padding,
  )
  .map(([lead, parts, trail]) => {
    const words = parts.map(([w]) => w);
    const joined = parts
      .map(([w, gap], index) => (index < parts.length - 1 ? w + gap : w))
      .join("");
    return { name: lead + joined + trail, words };
  });

describe("ownerInitials property", () => {
  // Feature: polish-and-docs, Property 1: Owner initials come from the first and last word
  it("PD-02.2 Feature: polish-and-docs, Property 1: Owner initials come from the first and last word", async () => {
    await fc.assert(
      fc.asyncProperty(spacedName, async ({ name, words }) => {
        const first = words[0][0].toUpperCase();
        const last = words[words.length - 1][0].toUpperCase();
        const expected = words.length > 1 ? first + last : first;
        const result = ownerInitials(name);
        expect(result).toMatch(/^[A-Z]{1,2}$/);
        expect(result).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
});
