import { describe, expect, it } from "vitest";
import { checkBanner, findingTone } from "../lib/messageFindingText";
import type { MessageCheckResult } from "../types/messageCheck";

function result(overrides: Partial<MessageCheckResult>): MessageCheckResult {
  return {
    id: "check-1",
    codeVerdict: "sent",
    linkVerdict: "no-links",
    phoneVerdict: "no-numbers",
    ...overrides,
  };
}

const DANGER_BANNER = {
  tone: "danger",
  icon: "alert",
  title: "This message shows warning signs",
  text: "Don't click links or call numbers in it.",
};

const COULD_NOT_CHECK_BANNER = {
  tone: "held",
  icon: "cloud-off",
  title: "We couldn't finish every check",
  text: "Treat this message with care until you've talked to us.",
};

const SENT_BANNER = {
  tone: "teal",
  icon: "file-search",
  title: "We found this code in our records",
  text: "That doesn't make the message safe on its own.",
};

describe("checkBanner", () => {
  it.each([
    ["no record", { codeVerdict: "no-record" }],
    ["no code", { codeVerdict: "no-code" }],
    ["a flagged link on a sent code", { linkVerdict: "flagged" }],
  ] as const)("PD-11.1: shows the danger banner for %s", (_name, overrides) => {
    expect(checkBanner(result(overrides))).toEqual(DANGER_BANNER);
  });

  it("PD-11.1: suspicious wins over could-not-check", () => {
    const banner = checkBanner(
      result({ codeVerdict: "no-record", linkVerdict: "could-not-check", phoneVerdict: "could-not-check" }),
    );
    expect(banner).toEqual(DANGER_BANNER);
  });

  it.each([
    ["links", { linkVerdict: "could-not-check" }],
    ["phone numbers", { phoneVerdict: "could-not-check" }],
  ] as const)("PD-11.1: shows the held banner when %s could not be checked", (_name, overrides) => {
    expect(checkBanner(result(overrides))).toEqual(COULD_NOT_CHECK_BANNER);
  });

  it("PD-11.1: could-not-check wins over a sent code", () => {
    expect(checkBanner(result({ codeVerdict: "sent", linkVerdict: "could-not-check" }))).toEqual(
      COULD_NOT_CHECK_BANNER,
    );
  });

  it("PD-11.1: shows the teal banner for a sent code with nothing else to report", () => {
    expect(checkBanner(result({ linkVerdict: "not-flagged", phoneVerdict: "reported" }))).toEqual(SENT_BANNER);
  });

  it("PD-11.1: no banner text calls the message safe", () => {
    const banner = checkBanner(result({}));
    expect(banner?.title).not.toMatch(/\bsafe\b/i);
  });
});

describe("findingTone", () => {
  it("PD-11.3: danger for a flagged link", () => {
    expect(findingTone("link", "flagged")).toBe("danger");
  });

  it("PD-11.3: danger for no record and for no reference code", () => {
    expect(findingTone("code", "no-record")).toBe("danger");
    expect(findingTone("code", "no-code")).toBe("danger");
  });

  it("PD-11.3: held for gift card, crypto, and rushing notes", () => {
    expect(findingTone("note", "gift card")).toBe("held");
    expect(findingTone("note", "crypto")).toBe("held");
    expect(findingTone("note", "urgent")).toBe("held");
  });

  it("PD-11.3: sent for a code we sent", () => {
    expect(findingTone("code", "sent")).toBe("sent");
  });

  it("PD-11.3: info for findings that found nothing or could not be checked", () => {
    expect(findingTone("link", "not-flagged")).toBe("info");
    expect(findingTone("link", "could-not-check")).toBe("info");
    expect(findingTone("phone", "not-found")).toBe("info");
    expect(findingTone("phone", "could-not-check")).toBe("info");
  });

  it("PD-11.3: neutral otherwise", () => {
    expect(findingTone("phone", "reported")).toBe("neutral");
  });
});
