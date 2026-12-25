import { describe, expect, it } from "vitest";
import { answeredProgress } from "../lib/answeredProgress";

const IDS = ["a", "b", "c", "d"];

describe("answeredProgress", () => {
  it("PD-6.2: counts zero answered", () => {
    expect(answeredProgress({ a: null, b: null, c: null, d: null }, IDS)).toEqual({
      answered: 0,
      total: 4,
      percent: 0,
    });
  });

  it("PD-6.2: counts some answered", () => {
    expect(answeredProgress({ a: "yes", b: "no", c: null, d: null }, IDS)).toEqual({
      answered: 2,
      total: 4,
      percent: 50,
    });
  });

  it("PD-6.2: counts all answered", () => {
    expect(answeredProgress({ a: "yes", b: "no", c: "no", d: "yes" }, IDS)).toEqual({
      answered: 4,
      total: 4,
      percent: 100,
    });
  });

  it("PD-6.2: does not count null or missing answers", () => {
    expect(answeredProgress({ a: "yes", b: null }, IDS).answered).toBe(1);
  });

  it("PD-6.2: gives 0 percent for an empty list", () => {
    expect(answeredProgress({}, [])).toEqual({ answered: 0, total: 0, percent: 0 });
  });
});
