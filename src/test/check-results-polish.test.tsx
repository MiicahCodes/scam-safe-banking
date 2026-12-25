import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { BAD_URL, answerCheck, checkResult, ok } from "./apiFixtures";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { TONES } from "../lib/colors";
import type { MessageCheckResult } from "../types/messageCheck";

// PD-11 and PD-12: the polished check results (mockups 11, 12 and 13).
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
const user = userEvent.setup();

const SUSPICIOUS_TITLE = "This message shows warning signs";
const SUSPICIOUS_LINE = "Don't click links or call numbers in it.";
const COULD_NOT_TITLE = "We couldn't finish every check";
const COULD_NOT_LINE = "Treat this message with care until you've talked to us.";
const SENT_TITLE = "We found this code in our records";
const SENT_LINE = "That doesn't make the message safe on its own.";
const CALL_PRIMARY = `Call us: ${BANK_PHONE_NUMBER}`;
const GIFT_SAMPLE = SAMPLE_MESSAGES.find((s) => s.id === "gift-cards")!;
const DANGEROUS_SAMPLE = SAMPLE_MESSAGES.find((s) => s.id === "dangerous-link")!;
const CHECK_ICONS = [
  ".tabler-icon-check",
  ".tabler-icon-circle-check",
  ".tabler-icon-file-check",
  ".tabler-icon-shield-check",
];

beforeEach(() => {
  vi.mocked(api.checkMessage).mockReset();
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

async function submit(code: string, message: string) {
  if (code) await user.type(screen.getByLabelText("Reference code"), code);
  await user.type(screen.getByLabelText("The message"), message);
  await user.click(screen.getByRole("button", { name: "Check this message" }));
  await screen.findByText("What we found");
}

async function showMock(overrides: Partial<MessageCheckResult>) {
  vi.mocked(api.checkMessage).mockResolvedValue(ok({ check: checkResult(overrides) }));
  renderScreen(<CheckPage />);
  await submit("HBL-2026-0892", "Hello");
}

/** The row holding a finding: the icon, the chip and the sentence share one Group. */
function rowOf(text: string | RegExp): HTMLElement {
  const row = screen.getByText(text).closest<HTMLElement>(".mantine-Group-root");
  if (!row) throw new Error(`No finding row around ${String(text)}`);
  return row;
}

function bannerOf(title: string): HTMLElement {
  const banner = screen.getByText(title).closest<HTMLElement>("[role='alert'], [role='status']");
  if (!banner) throw new Error(`No banner around ${title}`);
  return banner;
}

function allBanners(): HTMLElement[] {
  return [SUSPICIOUS_TITLE, COULD_NOT_TITLE, SENT_TITLE].flatMap((title) => {
    const found = screen.queryByText(title);
    return found ? [found] : [];
  });
}

function follows(first: HTMLElement, second: HTMLElement) {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe("PD-11.1: the banner above the findings", () => {
  it("PD-11.1: a suspicious message shows a red-tinted alert banner with an alert icon, title and line", async () => {
    renderScreen(<CheckPage />);
    await submit(DANGEROUS_SAMPLE.code, "Pay now");
    const banner = bannerOf(SUSPICIOUS_TITLE);
    expect(banner).toHaveAttribute("role", "alert");
    expect(banner.querySelector(".tabler-icon-alert-triangle, .tabler-icon-alert-circle")).not.toBeNull();
    expect(within(banner).getByText(SUSPICIOUS_LINE)).toBeInTheDocument();
    expect(banner.style.backgroundColor).toBe(hexToRgb(TONES.danger.backgroundColor));
  });

  it("PD-11.1: the banner is above the findings", async () => {
    renderScreen(<CheckPage />);
    await submit(DANGEROUS_SAMPLE.code, "Pay now");
    expect(follows(bannerOf(SUSPICIOUS_TITLE), screen.getByText("We have no record of this message."))).toBe(true);
  });

  it("PD-11.1: a could-not-check result shows an amber banner with a cloud-off icon", async () => {
    await showMock({ linkVerdict: "could-not-check" });
    const banner = bannerOf(COULD_NOT_TITLE);
    expect(banner.querySelector(".tabler-icon-cloud-off")).not.toBeNull();
    expect(within(banner).getByText(COULD_NOT_LINE)).toBeInTheDocument();
    expect(banner.style.backgroundColor).toBe(hexToRgb(TONES.held.backgroundColor));
  });

  it("PD-11.1: a sent code shows a green banner with the records line", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-0892", "Your statement is ready");
    const banner = bannerOf(SENT_TITLE);
    expect(within(banner).getByText(SENT_LINE)).toBeInTheDocument();
    expect(banner.style.backgroundColor).toBe(hexToRgb(TONES.teal.backgroundColor));
  });

  it("PD-11.1: no banner before a check has been run", () => {
    renderScreen(<CheckPage />);
    expect(allBanners()).toHaveLength(0);
  });

  it("PD-11.1: suspicious wins over could-not-check and sent, and only one banner shows", async () => {
    await showMock({ codeVerdict: "no-record", linkVerdict: "could-not-check", phoneVerdict: "could-not-check" });
    expect(screen.getByText(SUSPICIOUS_TITLE)).toBeInTheDocument();
    expect(allBanners()).toHaveLength(1);
  });

  it("PD-11.1: a flagged link on a sent code is suspicious, not the green banner", async () => {
    await showMock({ linkVerdict: "flagged" });
    expect(screen.getByText(SUSPICIOUS_TITLE)).toBeInTheDocument();
    expect(allBanners()).toHaveLength(1);
  });

  it("PD-11.1: could-not-check wins over a sent code, and only one banner shows", async () => {
    await showMock({ codeVerdict: "sent", phoneVerdict: "could-not-check" });
    expect(screen.getByText(COULD_NOT_TITLE)).toBeInTheDocument();
    expect(allBanners()).toHaveLength(1);
  });
});

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

describe("PD-11.2, PD-11.3 and PD-11.4: a row for each finding", () => {
  it("PD-11.2: the sent code row has a file-search icon, a sent chip, the date and subject, and the match prompt", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-0892", "Your statement is ready");
    const row = rowOf("We sent this on November 1, 2026: “Your statement is ready”");
    expect(row.querySelector(".tabler-icon-file-search")).not.toBeNull();
    expect(row.querySelector('[data-variant="sent"]')).toHaveTextContent("We sent this");
    expect(screen.getByText("Does your message match this one?")).toBeInTheDocument();
    expect(screen.getByText("Someone could copy a real reference code onto a different message.")).toBeInTheDocument();
  });

  it("PD-11.3: an unknown code row has a file-search icon, a danger chip and the no-record sentence", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-9999", "Pay now");
    const row = rowOf("We have no record of this message.");
    expect(row.querySelector(".tabler-icon-file-search")).not.toBeNull();
    expect(row.querySelector('[data-variant="danger"]')).not.toBeNull();
  });

  it("PD-11.3: a message with no code is a danger chip with the no-code sentence", async () => {
    renderScreen(<CheckPage />);
    await submit("", GIFT_SAMPLE.text);
    const row = rowOf("No reference code — real Harborlight messages always include a reference code.");
    expect(row.querySelector(".tabler-icon-file-search")).not.toBeNull();
    expect(row.querySelector('[data-variant="danger"]')).not.toBeNull();
  });

  it("PD-11.3: a flagged link row has a link icon, a danger chip and the table sentence", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-9999", `Click ${BAD_URL}`);
    const row = rowOf("The message contains a link that has been flagged as dangerous.");
    expect(row.querySelector(".tabler-icon-link")).not.toBeNull();
    expect(row.querySelector('[data-variant="danger"]')).toHaveTextContent("Dangerous link found");
  });

  it("PD-11.3: a link with nothing flagged has a link icon and an info chip", async () => {
    await showMock({ linkVerdict: "not-flagged" });
    const row = rowOf(/No dangerous links were detected/);
    expect(row.querySelector(".tabler-icon-link")).not.toBeNull();
    expect(row.querySelector('[data-variant="info"]')).toHaveTextContent("No dangerous links detected");
  });

  it("PD-11.3: a reported phone number row has a phone icon, a neutral chip and the table sentence", async () => {
    await showMock({ phoneVerdict: "reported" });
    const row = rowOf(/has been reported by other people/);
    expect(row.querySelector(".tabler-icon-phone")).not.toBeNull();
    expect(row.querySelector('[data-variant="neutral"]')).toHaveTextContent("Number reported by others");
  });

  it("PD-11.3: a number not found in reports has a phone icon and an info chip", async () => {
    await showMock({ phoneVerdict: "not-found" });
    const row = rowOf(/was not found in the FCC/);
    expect(row.querySelector(".tabler-icon-phone")).not.toBeNull();
    expect(row.querySelector('[data-variant="info"]')).not.toBeNull();
  });

  it("PD-11.4: the gift-card note is a row with a gift icon and a held chip", async () => {
    await showMock({ scamKeywords: ["gift card"] });
    const row = rowOf("Harborlight will never ask you to pay with gift cards or crypto.");
    expect(row.querySelector(".tabler-icon-gift")).not.toBeNull();
    expect(row.querySelector('[data-variant="held"]')).not.toBeNull();
  });

  it("PD-11.3: the rushing note is a row with a held chip", async () => {
    await showMock({ scamKeywords: ["urgent"] });
    const row = rowOf("Harborlight will never rush you to act or to pay.");
    expect(row.querySelector('[data-variant="held"]')).not.toBeNull();
    expect(row.querySelector("svg")).not.toBeNull();
  });

  it("PD-11.4: the gift-card sample shows code, link, and gift rows, and no check-mark icon anywhere", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue(
      ok({
        check: checkResult({
          codeVerdict: "no-code",
          linkVerdict: "not-flagged",
          phoneVerdict: "not-found",
          sentAt: undefined,
          subject: undefined,
          scamKeywords: ["gift card"],
        }),
      }),
    );
    renderScreen(<CheckPage />);
    await submit("", GIFT_SAMPLE.text);
    for (const selector of [".tabler-icon-file-search", ".tabler-icon-link", ".tabler-icon-phone", ".tabler-icon-gift"]) {
      expect(document.body.querySelector(selector), selector).not.toBeNull();
    }
    for (const selector of CHECK_ICONS) expect(document.body.querySelector(selector), selector).toBeNull();
  });

  it("PD-11.4: the sent banner and a clean sent result have no check-mark icon", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-0892", "Your statement is ready");
    for (const selector of CHECK_ICONS) expect(document.body.querySelector(selector), selector).toBeNull();
  });
});

describe("PD-11.5: the Call us button", () => {
  it("PD-11.5: a suspicious message has a primary filled tel: button 'Call us: 1-800-555-0199'", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-9999", "Pay now");
    const call = screen.getByRole("link", { name: CALL_PRIMARY });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(call).toHaveAttribute("data-variant", "filled");
    expect(screen.queryByRole("link", { name: "Still unsure? Call us" })).not.toBeInTheDocument();
  });

  it("PD-11.5: any other result has an outline 'Still unsure? Call us' tel: button", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-0892", "Your statement is ready");
    const call = screen.getByRole("link", { name: "Still unsure? Call us" });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(call).toHaveAttribute("data-variant", "outline");
    expect(screen.queryByRole("link", { name: CALL_PRIMARY })).not.toBeInTheDocument();
  });
});

describe("PD-11.6 and PD-11.7: what stays", () => {
  it("PD-11.6: a suspicious message with a held payment still offers 'Cancel my held payment'", async () => {
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { paymentStatus: "held" });
    await submit("HBL-2026-9999", "Pay now");
    expect(screen.getByRole("button", { name: "Cancel my held payment" })).toBeInTheDocument();
  });

  it("PD-11.6: with no held payment there is no cancel button", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-9999", "Pay now");
    expect(screen.queryByRole("button", { name: "Cancel my held payment" })).not.toBeInTheDocument();
  });

  it("PD-11.6: the line about calling us stays on a result that is not suspicious", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-0892", "Your statement is ready");
    expect(
      screen.getByText(`If something still doesn't feel right, call us on ${BANK_PHONE_NUMBER}.`),
    ).toBeInTheDocument();
  });

  it("PD-11.7: no word 'safe' appears except the banner's 'doesn't make the message safe' and the table's 'does not mean'", async () => {
    renderScreen(<CheckPage />);
    await submit("HBL-2026-0892", "Your statement is ready");
    const text = (document.body.textContent ?? "")
      .replace(SENT_LINE, "")
      .replace(/does not mean [^.]*?\bsafe\b/gi, "");
    expect(text).not.toMatch(/\bsafe\b/i);
  });
});

describe("PD-12: when a check could not be made", () => {
  it("PD-12.1: shows the amber banner when only the links could not be checked", async () => {
    await showMock({ linkVerdict: "could-not-check" });
    expect(screen.getByText(COULD_NOT_TITLE)).toBeInTheDocument();
    expect(screen.getByText(COULD_NOT_LINE)).toBeInTheDocument();
  });

  it("PD-12.2: the links row says 'Couldn't check links right now' and 'Don't open them until you're sure.'", async () => {
    await showMock({ linkVerdict: "could-not-check" });
    const row = rowOf("Don't open them until you're sure.");
    expect(within(row).getByText("Couldn't check links right now")).toBeInTheDocument();
    expect(row.querySelector(".tabler-icon-link")).not.toBeNull();
  });

  it("PD-12.2: the phone row says 'Couldn't check phone numbers right now' and 'Don't call them until you're sure.'", async () => {
    await showMock({ phoneVerdict: "could-not-check" });
    const row = rowOf("Don't call them until you're sure.");
    expect(within(row).getByText("Couldn't check phone numbers right now")).toBeInTheDocument();
    expect(row.querySelector(".tabler-icon-phone")).not.toBeNull();
  });

  it("PD-12.3: no rows for links or phone numbers when there are none", async () => {
    await showMock({ linkVerdict: "could-not-check", phoneVerdict: "no-numbers" });
    expect(screen.queryByText("Couldn't check phone numbers right now")).not.toBeInTheDocument();
    expect(screen.queryByText("Don't call them until you're sure.")).not.toBeInTheDocument();
  });

  it("PD-12.3: no links row when there are no links", async () => {
    await showMock({ linkVerdict: "no-links", phoneVerdict: "could-not-check" });
    expect(screen.queryByText("Don't open them until you're sure.")).not.toBeInTheDocument();
    expect(screen.queryByText("Couldn't check links right now")).not.toBeInTheDocument();
  });
});
