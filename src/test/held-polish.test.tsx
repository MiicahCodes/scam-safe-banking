import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import HeldPage from "../app/held/page";
import * as api from "../lib/api";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { TONES } from "../lib/colors";
import type { CurrentPayment } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

// PD-7: the restyled Held screen (mockup 06), with the existing hold wording from UP-15 and UP-16.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api");

const PAYMENT: CurrentPayment = {
  id: "pay-1",
  payee: "Alex Rivera",
  amountCents: 90_000,
  memo: "",
  isNewPayee: true,
};
const NO_RECORD: MessageCheckResult = {
  id: "check-1",
  codeVerdict: "no-record",
  linkVerdict: "not-flagged",
  phoneVerdict: "no-numbers",
};
const QUESTIONS_REASON =
  "This can happen when a payment has features that sometimes appear in scams. You can still send it — it's your money.";
const NO_RECORD_FINDING = "You checked a message and we have no record of sending it.";

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.releasePayment).mockClear();
});

function renderHeld(holdReason: "questions" | "suspicious-message" = "questions") {
  return renderScreen(<HeldPage />, PAYMENT, {
    holdReason,
    paymentStatus: "held",
    messageCheckResult: holdReason === "suspicious-message" ? NO_RECORD : null,
  });
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

/** The closest ancestor (or the element itself) that paints the given Tone's background. */
function toneBackgroundOf(element: Element, tone: keyof typeof TONES): HTMLElement | null {
  const wanted = [TONES[tone].backgroundColor.toLowerCase(), hexToRgb(TONES[tone].backgroundColor)];
  let node: Element | null = element;
  while (node) {
    const css = (node as HTMLElement).style?.cssText.toLowerCase() ?? "";
    if (wanted.some((value) => css.includes(value))) return node as HTMLElement;
    node = node.parentElement;
  }
  return null;
}

function filledButtons(container: HTMLElement) {
  return container.querySelectorAll('.mantine-Button-root[data-variant="filled"]');
}

describe("Held screen: hero", () => {
  it("PD-7.1: shows an amber circle with a hand icon", () => {
    const { container } = renderHeld();
    const icon = container.querySelector('svg[class*="tabler-icon-hand"]');
    expect(icon, "hand icon").not.toBeNull();
    const circle = icon!.closest("[aria-hidden='true']");
    expect(circle, "icon is hidden from screen readers").not.toBeNull();
    expect(toneBackgroundOf(circle!, "held"), "amber circle").not.toBeNull();
  });

  it("PD-7.1: shows the title and the line that the money has not left the account", () => {
    renderHeld();
    expect(screen.getByRole("heading", { name: "We're holding this payment" })).toBeInTheDocument();
    expect(screen.getByText("Your money hasn't left your account.")).toBeInTheDocument();
  });

  it("PD-7.1: no longer shows the old alert wording", () => {
    renderHeld();
    expect(screen.queryByText("We've paused your payment")).not.toBeInTheDocument();
    expect(screen.queryByText(/has been paused\./)).not.toBeInTheDocument();
  });
});

describe("Held screen: card", () => {
  it("PD-7.2: shows the rows To and Amount with the payee and the amount", () => {
    renderHeld();
    expect(screen.getByText("To").tagName).toBe("DT");
    expect(screen.getByText("Alex Rivera").tagName).toBe("DD");
    expect(screen.getByText("Amount").tagName).toBe("DT");
    expect(screen.getByText("$900.00").tagName).toBe("DD");
  });

  it("PD-7.2: shows the hold reason text in an amber box after the questions", () => {
    renderHeld("questions");
    const reason = screen.getByText(QUESTIONS_REASON);
    expect(toneBackgroundOf(reason, "held"), "amber box").not.toBeNull();
  });

  it("PD-7.2: shows the findings in the amber box after a suspicious message", () => {
    renderHeld("suspicious-message");
    const finding = screen.getByText(NO_RECORD_FINDING);
    const box = toneBackgroundOf(finding, "held");
    expect(box, "amber box").not.toBeNull();
    expect(within(box!).getByText(QUESTIONS_REASON)).toBeInTheDocument();
  });
});

describe("Held screen: buttons", () => {
  it("PD-7.3: Call us first is a tel: link with a phone icon and the number visible", () => {
    renderHeld();
    const call = screen.getByRole("link", { name: /Call us first/ });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(call.getAttribute("data-variant")).toBe("filled");
    expect(call.querySelector('svg[class*="tabler-icon-phone"]')).not.toBeNull();
    expect(within(call).getByText(BANK_PHONE_NUMBER)).toBeInTheDocument();
  });

  it("PD-7.3: the note about the number on the back of the card follows the button", () => {
    renderHeld();
    const call = screen.getByRole("link", { name: /Call us first/ });
    const note = screen.getByText("Or use the number on the back of your card.");
    expect(call.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("PD-7.4: Cancel payment is an outline button", () => {
    renderHeld();
    const cancel = screen.getByRole("button", { name: "Cancel payment" });
    expect(cancel.getAttribute("data-variant")).toBe("outline");
  });

  it("PD-7.4: Release anyway is a quiet underlined link below Cancel payment, not a Button", () => {
    renderHeld();
    const cancel = screen.getByRole("button", { name: "Cancel payment" });
    const release = screen.getByRole("button", { name: "Release anyway" });
    expect(release.classList.contains("mantine-Button-root")).toBe(false);
    const underlined =
      release.getAttribute("data-underline") === "always" || release.style.textDecoration.includes("underline");
    expect(underlined, "underlined").toBe(true);
    expect(cancel.compareDocumentPosition(release) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("PD-7.5: Call us first is the only filled button", () => {
    const { container } = renderHeld();
    const filled = filledButtons(container);
    expect(filled).toHaveLength(1);
    expect(filled[0]).toHaveTextContent("Call us first");
  });

  it("PD-7.5: there is still exactly one filled button after a suspicious message", () => {
    const { container } = renderHeld("suspicious-message");
    expect(filledButtons(container)).toHaveLength(1);
  });
});
