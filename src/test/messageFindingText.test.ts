import { describe, it, expect } from "vitest";
import { describeLinkVerdict, describePhoneVerdict } from "../lib/messageFindingText";
import type { LinkVerdict, PhoneVerdict } from "../types/messageCheck";

describe("describeLinkVerdict", () => {
  const rows: [LinkVerdict, RegExp | null][] = [
    ["flagged", /flagged as dangerous/],
    ["not-flagged", /no dangerous links were detected.*does not mean the message is safe/i],
    ["could-not-check", /links could not be checked right now/i],
    ["no-links", null],
  ];
  for (const [verdict, expected] of rows) {
    it(`CM-11.4: ${verdict}`, () => {
      const text = describeLinkVerdict(verdict);
      if (expected) expect(text).toMatch(expected);
      else expect(text).toBeNull();
    });
  }
});

describe("describePhoneVerdict", () => {
  const rows: [PhoneVerdict, RegExp | null][] = [
    ["reported", /reported by other people.*not verified/i],
    ["not-found", /not found in the FCC[’']s unwanted call reports.*does not mean it is safe/i],
    ["could-not-check", /numbers could not be checked right now/i],
    ["no-numbers", null],
  ];
  for (const [verdict, expected] of rows) {
    it(`CM-11.5: ${verdict}`, () => {
      const text = describePhoneVerdict(verdict);
      if (expected) expect(text).toMatch(expected);
      else expect(text).toBeNull();
    });
  }
});

describe("finding text never says safe", () => {
  it("CM-11.6: only the phrase 'does not mean ... is safe' uses the word", () => {
    const links: LinkVerdict[] = ["flagged", "not-flagged", "could-not-check", "no-links"];
    const phones: PhoneVerdict[] = ["reported", "not-found", "could-not-check", "no-numbers"];
    const texts = [...links.map(describeLinkVerdict), ...phones.map(describePhoneVerdict)];
    for (const text of texts) {
      const rest = (text ?? "").replace(/does not mean [^.]*?\bsafe\b/gi, "");
      expect(rest).not.toMatch(/\bsafe\b/i);
    }
  });
});
