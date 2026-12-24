import { describe, it, expect } from "vitest";
import { fakeMessageCheck } from "../lib/fakeDecisions";

// These tests cover UP-19 and UP-25.
// fakeMessageCheck is a placeholder for src/server/messageCheck.ts.
// The seeded bad URL is defined in prototypeData.ts and re-exported from fakeDecisions.ts.

const KNOWN_CODE = "HBL-2026-0892";
const UNKNOWN_CODE = "HBL-2026-9999";
const BAD_URL = "http://harborlight-secure.phishingsite.example/verify";

describe("fakeMessageCheck — reference code lookup", () => {
  it("UP-25: known code HBL-2026-0892 returns 'sent' with correct date and subject", () => {
    const result = fakeMessageCheck(KNOWN_CODE, "Some message body");
    expect(result.verdict).toBe("sent");
    expect(result.date).toBe("1 November 2026");
    expect(result.subject).toBe("Your statement is ready");
  });

  it("UP-19: unrecognised code returns 'no-record'", () => {
    const result = fakeMessageCheck(UNKNOWN_CODE, "Some message body");
    expect(result.verdict).toBe("no-record");
  });

  it("UP-19: empty code returns 'no-code'", () => {
    const result = fakeMessageCheck("", "Some message body");
    expect(result.verdict).toBe("no-code");
  });

  it("UP-19: whitespace-only code returns 'no-code'", () => {
    const result = fakeMessageCheck("   ", "Some message body");
    expect(result.verdict).toBe("no-code");
  });
});

describe("fakeMessageCheck — URL check", () => {
  it("UP-19: message body containing the seeded bad URL returns 'suspicious-url'", () => {
    const result = fakeMessageCheck(KNOWN_CODE, `Click here: ${BAD_URL}`);
    expect(result.urlVerdict).toBe("suspicious-url");
  });

  it("UP-19: message body with no bad URL returns 'ok'", () => {
    const result = fakeMessageCheck(KNOWN_CODE, "No links here, just text.");
    expect(result.urlVerdict).toBe("ok");
  });

  it("UP-19: bad URL with unknown code — code verdict is no-record, url verdict is suspicious-url", () => {
    const result = fakeMessageCheck(UNKNOWN_CODE, `See ${BAD_URL} for details`);
    expect(result.verdict).toBe("no-record");
    expect(result.urlVerdict).toBe("suspicious-url");
  });
});
