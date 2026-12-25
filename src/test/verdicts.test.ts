import { describe, expect, it } from "vitest";
import { isSuspiciousResult } from "../lib/isSuspiciousResult";
import { combineLinkVerdicts, combinePhoneVerdicts } from "../server/verdicts";
import type {
  CodeVerdict,
  LinkOutcome,
  LinkVerdict,
  PhoneOutcome,
  PhoneVerdict,
} from "../types/messageCheck";

describe("combineLinkVerdicts", () => {
  it("CM-4.7: flagged wins over everything", () => {
    const items: LinkOutcome[] = ["not-flagged", "could-not-check", "flagged"];
    expect(combineLinkVerdicts(items)).toBe("flagged");
  });

  it("CM-4.7: could-not-check wins over not-flagged", () => {
    expect(combineLinkVerdicts(["not-flagged", "could-not-check"])).toBe("could-not-check");
  });

  it("CM-4.7: all not-flagged gives not-flagged", () => {
    expect(combineLinkVerdicts(["not-flagged", "not-flagged"])).toBe("not-flagged");
  });

  it("CM-4.7: an empty list gives no-links", () => {
    expect(combineLinkVerdicts([])).toBe("no-links");
  });
});

describe("combinePhoneVerdicts", () => {
  it("CM-5.6: reported wins over everything", () => {
    const items: PhoneOutcome[] = ["not-found", "could-not-check", "reported"];
    expect(combinePhoneVerdicts(items)).toBe("reported");
  });

  it("CM-5.6: could-not-check wins over not-found", () => {
    expect(combinePhoneVerdicts(["not-found", "could-not-check"])).toBe("could-not-check");
  });

  it("CM-5.6: all not-found gives not-found", () => {
    expect(combinePhoneVerdicts(["not-found"])).toBe("not-found");
  });

  it("CM-5.6: an empty list gives no-numbers", () => {
    expect(combinePhoneVerdicts([])).toBe("no-numbers");
  });
});

describe("suspicious rule", () => {
  const codes: CodeVerdict[] = ["sent", "no-record", "no-code"];
  const links: LinkVerdict[] = ["flagged", "not-flagged", "could-not-check", "no-links"];
  const phones: PhoneVerdict[] = ["reported", "not-found", "could-not-check", "no-numbers"];

  interface Row {
    code: CodeVerdict;
    link: LinkVerdict;
    phone: PhoneVerdict;
    suspicious: boolean;
  }

  // The phone verdict is part of the table to show it never changes the answer.
  const table: Row[] = codes.flatMap((code) =>
    links.flatMap((link) =>
      phones.map((phone) => ({
        code,
        link,
        phone,
        suspicious: code !== "sent" || link === "flagged",
      })),
    ),
  );

  it("CM-7.2 and CM-7.3: covers every code, link, and phone verdict", () => {
    expect(table).toHaveLength(3 * 4 * 4);
  });

  it.each(table)(
    "CM-7.2 and CM-7.3: code $code, link $link, phone $phone is suspicious: $suspicious",
    ({ code, link, phone, suspicious }) => {
      expect(isSuspiciousResult({ id: "x", codeVerdict: code, linkVerdict: link, phoneVerdict: phone })).toBe(suspicious);
    },
  );
});
