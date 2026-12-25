import { describe, expect, it } from "vitest";
import {
  MAX_LINKS,
  MAX_PHONE_NUMBERS,
  findLinks,
  findPhoneNumbers,
} from "../server/messageText";

describe("findLinks", () => {
  it("CM-3.1: returns http and https links", () => {
    expect(findLinks("Go to http://a.example/x or https://b.example/y now")).toEqual([
      "http://a.example/x",
      "https://b.example/y",
    ]);
  });

  it("CM-3.1: strips trailing punctuation", () => {
    expect(findLinks('See https://a.example/x. Or (https://b.example/y), "https://c.example"!')).toEqual([
      "https://a.example/x",
      "https://b.example/y",
      "https://c.example",
    ]);
  });

  it("CM-3.1: returns each link once", () => {
    expect(findLinks("https://a.example https://a.example, https://a.example.")).toEqual([
      "https://a.example",
    ]);
  });

  it("CM-3.1: drops links after the tenth", () => {
    const text = Array.from({ length: 11 }, (_, i) => `https://site${i + 1}.example`).join(" ");
    const links = findLinks(text);
    expect(MAX_LINKS).toBe(10);
    expect(links).toHaveLength(10);
    expect(links).not.toContain("https://site11.example");
  });

  it("CM-3.3: returns an empty list when there are no links", () => {
    expect(findLinks("No links here, call us.")).toEqual([]);
    expect(findLinks("")).toEqual([]);
  });
});

describe("findPhoneNumbers", () => {
  it.each([
    ["(555) 555-0100", "5555550100"],
    ["555-555-0100", "5555550100"],
    ["555.555.0100", "5555550100"],
    ["1-800-555-0100", "8005550100"],
    ["+1 555 555 0100", "5555550100"],
  ])("CM-3.2: finds %s", (written, digits) => {
    expect(findPhoneNumbers(`Call ${written} today`)).toEqual([digits]);
  });

  it("CM-3.2: drops the leading 1 from an 11-digit number", () => {
    expect(findPhoneNumbers("Call 1-555-555-0100")).toEqual(["5555550100"]);
  });

  it("CM-3.2: returns each number once, even in different formats", () => {
    expect(findPhoneNumbers("(555) 555-0100 or 555-555-0100 or +1 555 555 0100")).toEqual([
      "5555550100",
    ]);
  });

  it("CM-3.2: drops numbers after the third", () => {
    const numbers = findPhoneNumbers(
      "555-555-0101 555-555-0102 555-555-0103 555-555-0104",
    );
    expect(MAX_PHONE_NUMBERS).toBe(3);
    expect(numbers).toEqual(["5555550101", "5555550102", "5555550103"]);
  });

  it("CM-3.3: returns an empty list when there are no numbers", () => {
    expect(findPhoneNumbers("No numbers here, 12345.")).toEqual([]);
    expect(findPhoneNumbers("")).toEqual([]);
  });
});
