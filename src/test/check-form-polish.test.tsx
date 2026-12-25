import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { answerCheck, failed } from "./apiFixtures";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";
import { heightInPixels } from "./css";

// PD-10: the polished Check a message form (mockup 10).
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

const user = userEvent.setup();
const GOOGLE_TEST_PAGE = "http://testsafebrowsing.appspot.com/s/malware.html";
const CHIPS = ["Real statement", "Dangerous link", "Gift card ask"];

beforeEach(() => {
  vi.mocked(api.checkMessage).mockReset();
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

function follows(first: HTMLElement, second: HTMLElement) {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/** Mantine writes the wrap setting of a Group as a CSS variable; a plain flex box uses flex-wrap. */
function allowsWrapping(element: HTMLElement) {
  return element.style.flexWrap === "wrap" || element.style.getPropertyValue("--group-wrap") === "wrap";
}

describe("PD-10.1: heading area", () => {
  it("PD-10.1: shows the back link to the account with an arrow", () => {
    renderScreen(<CheckPage />);
    const link = screen.getByRole("link", { name: /Back to account/ });
    expect(link).toHaveAttribute("href", "/");
    expect(link.textContent?.includes("←") || link.querySelector("svg")).toBeTruthy();
  });

  it("PD-10.1: shows the title 'Check a message'", () => {
    renderScreen(<CheckPage />);
    expect(screen.getByRole("heading", { name: "Check a message" })).toBeInTheDocument();
  });

  it("PD-10.1: shows the line under the title", () => {
    renderScreen(<CheckPage />);
    expect(
      screen.getByText("Got a text or email that says it's from us? Paste it here and we'll look it over."),
    ).toBeInTheDocument();
  });
});

describe("PD-10.2: the form card", () => {
  it("PD-10.2: has 'The message' with its placeholder", () => {
    renderScreen(<CheckPage />);
    const field = screen.getByLabelText("The message");
    expect(field).toHaveAttribute("placeholder", "Paste the whole message…");
  });

  it("PD-10.2: has 'Reference code' with the hint '(if it has one)' and its placeholder", () => {
    renderScreen(<CheckPage />);
    const field = screen.getByLabelText(/^Reference code/);
    expect(field).toHaveAttribute("placeholder", "HBL-2026-…");
    expect(screen.getByText(/\(if it has one\)/)).toBeInTheDocument();
  });

  it("PD-10.2: shows the message, then the code, then a full-width primary button", () => {
    renderScreen(<CheckPage />);
    const message = screen.getByLabelText("The message");
    const code = screen.getByLabelText(/^Reference code/);
    const button = screen.getByRole("button", { name: "Check this message" });
    expect(follows(message, code)).toBe(true);
    expect(follows(code, button)).toBe(true);
    expect(button).toHaveAttribute("data-variant", "filled");
    expect(button).toHaveAttribute("data-block", "true");
  });

  it("PD-10.2: the fields and the button sit in one card, which is the only card before a result", () => {
    const { container } = renderScreen(<CheckPage />);
    const cards = container.querySelectorAll(".mantine-Paper-root");
    expect(cards).toHaveLength(1);
    const card = cards[0] as HTMLElement;
    expect(card).toContainElement(screen.getByLabelText("The message"));
    expect(card).toContainElement(screen.getByLabelText(/^Reference code/));
    expect(card).toContainElement(screen.getByRole("button", { name: "Check this message" }));
  });

  it("PD-10.2: an empty message still shows the error and sends nothing", async () => {
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    expect(screen.getByText("Please paste the message you want to check.")).toBeInTheDocument();
    expect(api.checkMessage).not.toHaveBeenCalled();
  });
});

describe("PD-10.3: Try a sample chips", () => {
  it("PD-10.3: shows 'Try a sample' under the button with the three chips in order", () => {
    renderScreen(<CheckPage />);
    const button = screen.getByRole("button", { name: "Check this message" });
    const group = screen.getByRole("group", { name: "Try a sample" });
    expect(follows(button, group)).toBe(true);
    const names = within(group)
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(names).toEqual(CHIPS);
  });

  it("PD-10.3: the old sample labels and group title are gone", () => {
    renderScreen(<CheckPage />);
    expect(screen.queryByRole("group", { name: "Try a sample message" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Try a (real|fake)/ })).not.toBeInTheDocument();
  });
});

describe("PD-10.4: choosing a chip", () => {
  it("PD-10.4: 'Dangerous link' fills the code and message and runs the check once", async () => {
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: "Dangerous link" }));
    expect(screen.getByLabelText(/^Reference code/)).toHaveValue("HBL-2026-9999");
    expect((screen.getByLabelText("The message") as HTMLTextAreaElement).value).toContain(GOOGLE_TEST_PAGE);
    await waitFor(() => expect(api.checkMessage).toHaveBeenCalledTimes(1));
    expect(api.checkMessage).toHaveBeenCalledWith("HBL-2026-9999", expect.stringContaining(GOOGLE_TEST_PAGE));
  });

  it("PD-10.4: 'Real statement' fills its code and runs the check once", async () => {
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: "Real statement" }));
    expect(screen.getByLabelText(/^Reference code/)).toHaveValue("HBL-2026-0892");
    await waitFor(() => expect(api.checkMessage).toHaveBeenCalledTimes(1));
  });

  it("PD-10.4: 'Gift card ask' leaves the code empty and runs the check once", async () => {
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: "Gift card ask" }));
    expect(screen.getByLabelText(/^Reference code/)).toHaveValue("");
    await waitFor(() => expect(api.checkMessage).toHaveBeenCalledTimes(1));
    expect(api.checkMessage).toHaveBeenCalledWith("", expect.stringMatching(/gift card/i));
  });

  it("PD-10.4: when the check fails, the error shows and the chips stay available", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue(failed("We couldn't reach Harborlight. Please try again."));
    renderScreen(<CheckPage />);
    await user.click(screen.getByRole("button", { name: "Real statement" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't reach Harborlight. Please try again.");
    expect(screen.getByRole("button", { name: "Dangerous link" })).toBeEnabled();
  });
});

describe("PD-10.5: chip layout and content", () => {
  it.each(CHIPS)("PD-10.5: the '%s' chip is at least 44px tall", (label) => {
    renderScreen(<CheckPage />);
    const chip = screen.getByRole("button", { name: label });
    expect(heightInPixels(chip.style.minHeight)).toBeGreaterThanOrEqual(44);
  });

  it("PD-10.5: the chips sit in a container that wraps onto a second line", () => {
    renderScreen(<CheckPage />);
    const chip = screen.getByRole("button", { name: "Real statement" });
    const container = chip.parentElement as HTMLElement;
    expect(allowsWrapping(container)).toBe(true);
    expect(container).toContainElement(screen.getByRole("button", { name: "Gift card ask" }));
  });

  it("PD-10.5: the samples keep their CM-12 codes, link, and numbers", () => {
    expect(SAMPLE_MESSAGES.map((s) => s.label)).toEqual(CHIPS);
    expect(SAMPLE_MESSAGES.map((s) => s.code)).toEqual(["HBL-2026-0892", "HBL-2026-9999", ""]);
    expect(SAMPLE_MESSAGES[1].text).toContain(GOOGLE_TEST_PAGE);
    expect(SAMPLE_MESSAGES.map((s) => s.text.match(/555-01\d\d/)?.[0] ?? "")).toEqual(["555-0199", "555-0142", "555-0173"]);
  });
});
