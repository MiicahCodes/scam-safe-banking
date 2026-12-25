import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { answerCheck } from "./apiFixtures";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";
import { heightInPixels } from "./css";
import { findLinks, findPhoneNumbers } from "../server/messageText";
// CM-12: the three one-click sample messages on the Check a message screen.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
const user = userEvent.setup();
const GOOGLE_TEST_PAGE = "http://testsafebrowsing.appspot.com/s/malware.html";
const REAL = "Try a real Harborlight message";
const DANGEROUS = "Try a fake message with a dangerous link";
const GIFT_CARDS = "Try a fake message asking for gift cards";
beforeEach(() => {
  vi.mocked(api.checkMessage).mockReset();
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});
describe("CM-12.1: the three samples", () => {
  it("CM-12.1: there are exactly three samples", () => {
    expect(SAMPLE_MESSAGES).toHaveLength(3);
  });
  it("CM-12.1: one is a real Harborlight message with code HBL-2026-0892", () => {
    expect(SAMPLE_MESSAGES.filter((s) => s.code === "HBL-2026-0892")).toHaveLength(1);
  });
  it("CM-12.1: one is a fake with code HBL-2026-9999 and the Google malware test link", () => {
    const fake = SAMPLE_MESSAGES.filter((s) => s.code === "HBL-2026-9999");
    expect(fake).toHaveLength(1);
    expect(fake[0].text).toContain(GOOGLE_TEST_PAGE);
  });
  it("CM-12.1: one has no code and asks for gift cards", () => {
    const noCode = SAMPLE_MESSAGES.filter((s) => s.code === "");
    expect(noCode).toHaveLength(1);
    expect(noCode[0].text.toLowerCase()).toContain("gift card");
  });
  it("CM-12.1: the screen shows the three labelled buttons in a group titled 'Try a sample message'", () => {
    renderScreen(<CheckPage />);
    const group = screen.getByRole("group", { name: "Try a sample message" });
    for (const label of [REAL, DANGEROUS, GIFT_CARDS]) {
      expect(within(group).getByRole("button", { name: label })).toBeInTheDocument();
    }
  });
});
describe("CM-12.3: fictional addresses and numbers", () => {
  it("CM-12.3: every link ends in .example except the Google test page", () => {
    const links = SAMPLE_MESSAGES.flatMap((s) => findLinks(s.text));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      if (link === GOOGLE_TEST_PAGE) continue;
      expect(new URL(link).hostname.endsWith(".example"), link).toBe(true);
    }
  });
  it("CM-12.3: every phone number is in the 555-01xx range", () => {
    const numbers = SAMPLE_MESSAGES.flatMap((s) => findPhoneNumbers(s.text));
    expect(numbers.length).toBeGreaterThan(0);
    for (const digits of numbers) {
      // findPhoneNumbers gives 10 digits: area code, exchange, line.
      expect(digits.slice(3, 6), digits).toBe("555");
      expect(digits.slice(6, 8), digits).toBe("01");
    }
  });
});
describe("CM-12.2: choosing a sample", () => {
  it("CM-12.2: fills the code and text and runs the check once", async () => {
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: DANGEROUS }));
    expect(screen.getByLabelText("Reference code")).toHaveValue("HBL-2026-9999");
    expect((screen.getByLabelText("Paste the message here") as HTMLTextAreaElement).value).toContain(
      GOOGLE_TEST_PAGE,
    );
    await waitFor(() => expect(api.checkMessage).toHaveBeenCalledTimes(1));
    expect(api.checkMessage).toHaveBeenCalledWith("HBL-2026-9999", expect.stringContaining(GOOGLE_TEST_PAGE));
  });
  it("CM-12.2: the no-code sample leaves the code empty", async () => {
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: GIFT_CARDS }));
    expect(screen.getByLabelText("Reference code")).toHaveValue("");
    await waitFor(() => expect(api.checkMessage).toHaveBeenCalledTimes(1));
    expect(api.checkMessage).toHaveBeenCalledWith("", expect.stringMatching(/gift card/i));
  });
});
describe("CM-12.4: sample buttons", () => {
  it.each([REAL, DANGEROUS, GIFT_CARDS])("CM-12.4: '%s' is a button at least 44px tall", (label) => {
    renderScreen(<CheckPage />);
    const button = screen.getByRole("button", { name: label });
    expect(heightInPixels(button.style.minHeight)).toBeGreaterThanOrEqual(44);
  });
});
