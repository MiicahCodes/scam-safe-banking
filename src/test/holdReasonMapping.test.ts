// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fromDbHoldReason, toDbHoldReason } from "../server/holdReasonMapping";

describe("hold reason mapping", () => {
  it("SS-5.3: maps the questions reason to the database value", () => {
    expect(toDbHoldReason("questions")).toBe("questions");
  });

  it("SS-5.3: maps the suspicious-message reason to the database value", () => {
    expect(toDbHoldReason("suspicious-message")).toBe("suspicious_message");
  });

  it("SS-5.3: maps no reason to null going to the database", () => {
    expect(toDbHoldReason(null)).toBeNull();
  });

  it("SS-5.3: maps the questions database value back", () => {
    expect(fromDbHoldReason("questions")).toBe("questions");
  });

  it("SS-5.3: maps the suspicious_message database value back", () => {
    expect(fromDbHoldReason("suspicious_message")).toBe("suspicious-message");
  });

  it("SS-5.3: maps a null database value to null", () => {
    expect(fromDbHoldReason(null)).toBeNull();
  });
});
