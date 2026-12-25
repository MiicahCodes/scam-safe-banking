import { describe, expect, it } from "vitest";
import { ownerInitials, payeeTileInitials } from "../lib/initials";

describe("ownerInitials", () => {
  it("PD-2.2: gives MC for Margaret Chen", () => {
    expect(ownerInitials("Margaret Chen")).toBe("MC");
  });

  it("PD-2.2: gives one letter for a one-word name", () => {
    expect(ownerInitials("Margaret")).toBe("M");
  });

  it("PD-2.2: ignores extra spaces and upper-cases lower-case names", () => {
    expect(ownerInitials("  margaret   chen ")).toBe("MC");
  });

  it("PD-2.2: gives an empty string for an empty name", () => {
    expect(ownerInitials("")).toBe("");
    expect(ownerInitials("   ")).toBe("");
  });
});

describe("payeeTileInitials", () => {
  it.each([
    ["Water Board", "WB"],
    ["Dr. Patel", "DP"],
    ["Corner Deli", "CD"],
    ["Landlord", "LA"],
  ])("PD-3.4: %s gives %s", (name, expected) => {
    expect(payeeTileInitials(name)).toBe(expected);
  });

  it("PD-3.4: gives an empty string for an empty name", () => {
    expect(payeeTileInitials("")).toBe("");
  });
});
