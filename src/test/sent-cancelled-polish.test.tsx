import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { ACCOUNT, failed, ok } from "./apiFixtures";
import SentPage from "../app/sent/page";
import CancelledPage from "../app/cancelled/page";
import * as api from "../lib/api";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { TONES } from "../lib/colors";
import type { CurrentPayment } from "../types/payment";

// PD-9: the restyled Sent and Cancelled screens (mockups 08 and 09).
vi.mock("@/lib/api");

const WATER_BILL: CurrentPayment = {
  id: "pay-1",
  payee: "Water Board",
  amountCents: 8_900,
  memo: "Water bill",
  isNewPayee: false,
};
const SUMMARY = {
  ...ACCOUNT,
  balanceCents: 1_236_100,
  recentPayments: [
    { id: "pay-1", payee: "Water Board", amountCents: 8_900, createdAt: "2026-12-25T12:00:00.000Z", status: "sent" as const },
  ],
};

beforeEach(() => {
  vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
});

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

function paintsTone(element: Element, tone: keyof typeof TONES): boolean {
  const css = (element as HTMLElement).style.cssText.toLowerCase();
  const { backgroundColor } = TONES[tone];
  return css.includes(backgroundColor.toLowerCase()) || css.includes(hexToRgb(backgroundColor));
}

function cardOf(element: Element): HTMLElement | null {
  return element.closest<HTMLElement>(".mantine-Paper-root");
}

describe("Sent screen", () => {
  it("PD-9.1: shows a green circle with a check-circle icon", () => {
    const { container } = renderScreen(<SentPage />, WATER_BILL);
    const icon = container.querySelector('svg[class*="tabler-icon-circle-check"]');
    expect(icon, "check-circle icon").not.toBeNull();
    const circle = icon!.closest("[aria-hidden='true']");
    expect(circle, "icon is hidden from screen readers").not.toBeNull();
    expect(paintsTone(circle!, "sent"), "green circle").toBe(true);
  });

  it("PD-9.1: shows the title and the line '<amount> to <payee>'", () => {
    renderScreen(<SentPage />, WATER_BILL);
    expect(screen.getByRole("heading", { name: "Payment sent" })).toBeInTheDocument();
    expect(screen.getByText("$89.00 to Water Board")).toBeInTheDocument();
  });

  it("PD-9.1: shows the New balance, Date, and Memo rows in a white card", async () => {
    renderScreen(<SentPage />, WATER_BILL);
    const balance = await screen.findByText("$12,361.00");
    expect(balance.tagName).toBe("DD");
    expect(screen.getByText("New balance").tagName).toBe("DT");
    expect(screen.getByText("Date").tagName).toBe("DT");
    expect(screen.getByText("Dec 25, 2026").tagName).toBe("DD");
    expect(screen.getByText("Memo").tagName).toBe("DT");
    expect(screen.getByText("Water bill").tagName).toBe("DD");
    const card = cardOf(balance);
    expect(card, "white card").not.toBeNull();
    expect(within(card!).getByText("Memo")).toBeInTheDocument();
  });

  it("PD-9.1: Back to account is the primary button and goes to the Dashboard", () => {
    const { container } = renderScreen(<SentPage />, WATER_BILL);
    const back = screen.getByRole("link", { name: "Back to account" });
    expect(back).toHaveAttribute("href", "/");
    expect(back.getAttribute("data-variant")).toBe("filled");
    expect(container.querySelectorAll('.mantine-Button-root[data-variant="filled"]')).toHaveLength(1);
  });

  it("PD-9.2: the New balance and Date come from the account summary and the payment's entry", async () => {
    renderScreen(<SentPage />, WATER_BILL);
    await screen.findByText("$12,361.00");
    expect(api.getAccount).toHaveBeenCalled();
    expect(screen.getByText("Dec 25, 2026")).toBeInTheDocument();
  });

  it("PD-9.2: leaves out New balance and Date when the summary fails", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(failed());
    renderScreen(<SentPage />, WATER_BILL);
    await screen.findByText("Memo");
    expect(screen.queryByText("New balance")).not.toBeInTheDocument();
    expect(screen.queryByText("Date")).not.toBeInTheDocument();
    expect(screen.getByText("$89.00 to Water Board")).toBeInTheDocument();
  });

  it("PD-9.2: leaves out Date when the payment is not in the recent payments, and keeps New balance", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok({ ...SUMMARY, recentPayments: [] }));
    renderScreen(<SentPage />, WATER_BILL);
    await screen.findByText("New balance");
    expect(screen.queryByText("Date")).not.toBeInTheDocument();
  });

  it("PD-9.3: leaves out the Memo row when the memo is empty", async () => {
    renderScreen(<SentPage />, { ...WATER_BILL, memo: "" });
    await screen.findByText("New balance");
    expect(screen.queryByText("Memo")).not.toBeInTheDocument();
  });
});

describe("Cancelled screen", () => {
  it("PD-9.4: shows the title once, as a heading, and no other text repeats it", () => {
    const { container } = renderScreen(<CancelledPage />);
    expect(screen.getAllByRole("heading", { name: "Payment cancelled" })).toHaveLength(1);
    const text = container.textContent ?? "";
    expect(text.match(/Payment cancelled/g)).toHaveLength(1);
    expect(screen.queryByText(/Payment cancelled —/)).not.toBeInTheDocument();
  });

  it("PD-9.4: shows the line that nothing was sent and the balance has not changed", () => {
    renderScreen(<CancelledPage />);
    expect(screen.getByText("Nothing was sent. Your balance hasn't changed.")).toBeInTheDocument();
  });

  it("PD-9.4: shows a blue circle with an x-circle icon", () => {
    const { container } = renderScreen(<CancelledPage />);
    const icon = container.querySelector('svg[class*="tabler-icon-circle-x"]');
    expect(icon, "x-circle icon").not.toBeNull();
    expect(paintsTone(icon!.closest("[aria-hidden='true']")!, "info"), "blue circle").toBe(true);
  });

  it("PD-9.5: shows the teal note", () => {
    renderScreen(<CancelledPage />);
    const note = screen.getByText("Good call. If someone is pressuring you, it's always OK to stop and talk to us.");
    let node: HTMLElement | null = note;
    let teal = false;
    while (node && !teal) {
      teal = paintsTone(node, "teal");
      node = node.parentElement;
    }
    expect(teal, "teal background").toBe(true);
  });

  it("PD-9.5: Call us is a primary tel: button with a phone icon and the number", () => {
    renderScreen(<CancelledPage />);
    const call = screen.getByRole("link", { name: `Call ${BANK_PHONE_NUMBER}` });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(call.getAttribute("data-variant")).toBe("filled");
    expect(call.querySelector('svg[class*="tabler-icon-phone"]')).not.toBeNull();
  });

  it("PD-9.5: Back to account is an outline button that goes to the Dashboard", () => {
    renderScreen(<CancelledPage />);
    const back = screen.getByRole("link", { name: "Back to account" });
    expect(back).toHaveAttribute("href", "/");
    expect(back.getAttribute("data-variant")).toBe("outline");
  });
});
