import { describe, it, expect } from "vitest";
import { fakeMessageCheck } from "../lib/fakeDecisions";
import { isSuspiciousResult } from "../lib/isSuspiciousResult";
import type { MessageCheckResult } from "../types/messageCheck";

// These tests cover UP-19, UP-25 and UP-26.
// fakeMessageCheck is a placeholder for src/server/messageCheck.ts.
// The code verdict and the link verdict are separate fields (UP-26).

const KNOWN_CODE = "HBL-2026-0892";
const UNKNOWN_CODE = "HBL-2026-9999";
const BAD_URL = "http://harborlight-secure.phishingsite.example/verify";

describe("fakeMessageCheck — reference code lookup", () => {
  it("UP-25: known code HBL-2026-0892 returns 'sent' with correct date and subject", () => {
    const result = fakeMessageCheck(KNOWN_CODE, "Some message body");
    expect(result.codeVerdict).toBe("sent");
    expect(result.date).toBe("November 1, 2026");
    expect(result.subject).toBe("Your statement is ready");
  });

  it("UP-19: unrecognised code returns 'no-record'", () => {
    const result = fakeMessageCheck(UNKNOWN_CODE, "Some message body");
    expect(result.codeVerdict).toBe("no-record");
  });

  it("UP-19: empty code returns 'no-code'", () => {
    const result = fakeMessageCheck("", "Some message body");
    expect(result.codeVerdict).toBe("no-code");
  });

  it("UP-19: whitespace-only code returns 'no-code'", () => {
    const result = fakeMessageCheck("   ", "Some message body");
    expect(result.codeVerdict).toBe("no-code");
  });
});

describe("fakeMessageCheck — reference code normalizing", () => {
  it("UP-19: a lower-case code with spaces around it still matches the log", () => {
    const result = fakeMessageCheck(" hbl-2026-0892 ", "Some message body");
    expect(result.codeVerdict).toBe("sent");
    expect(result.subject).toBe("Your statement is ready");
  });

  it("UP-19: a mixed-case code matches the log", () => {
    const result = fakeMessageCheck("Hbl-2026-0892", "Some message body");
    expect(result.codeVerdict).toBe("sent");
  });

  it("UP-19: an unknown code in lower case is still 'no-record'", () => {
    const result = fakeMessageCheck("hbl-2026-9999", "Some message body");
    expect(result.codeVerdict).toBe("no-record");
  });
});

describe("fakeMessageCheck — link check", () => {
  it("UP-19: message body containing the seeded bad URL returns linkVerdict 'flagged'", () => {
    const result = fakeMessageCheck(KNOWN_CODE, `Click here: ${BAD_URL}`);
    expect(result.linkVerdict).toBe("flagged");
  });

  it("UP-19: message body with no bad URL returns linkVerdict 'not-flagged'", () => {
    const result = fakeMessageCheck(KNOWN_CODE, "No links here, just text.");
    expect(result.linkVerdict).toBe("not-flagged");
  });

  it("UP-26: a flagged link does not change the code verdict", () => {
    const result = fakeMessageCheck(UNKNOWN_CODE, `See ${BAD_URL} for details`);
    expect(result.codeVerdict).toBe("no-record");
    expect(result.linkVerdict).toBe("flagged");
  });
});

describe("isSuspiciousResult", () => {
  const clean: MessageCheckResult = { id: "check-1", codeVerdict: "sent", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };

  it("UP-14: a known code with no flagged link is not suspicious", () => {
    expect(isSuspiciousResult(clean)).toBe(false);
  });

  it("UP-13: a code with no record is suspicious", () => {
    expect(isSuspiciousResult({ ...clean, codeVerdict: "no-record" })).toBe(true);
  });

  it("UP-13: a missing code is suspicious", () => {
    expect(isSuspiciousResult({ ...clean, codeVerdict: "no-code" })).toBe(true);
  });

  it("UP-13: a flagged link is suspicious even when the code is known", () => {
    expect(isSuspiciousResult({ ...clean, linkVerdict: "flagged" })).toBe(true);
  });
});
