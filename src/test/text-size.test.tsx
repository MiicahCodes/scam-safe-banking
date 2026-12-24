import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import DashboardPage from "../app/page";
import SendPage from "../app/send/page";
import QuestionsPage from "../app/questions/page";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";
import SentPage from "../app/sent/page";
import CancelledPage from "../app/cancelled/page";
import CheckPage from "../app/check/page";

// UP-01: all text, including secondary text, renders at 18px or larger.
// Mantine's sm and xs sizes are 16px and 14px, so no text element may use them.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const SCREENS: { name: string; screen: ReactElement; withPayment: boolean }[] = [
  { name: "Dashboard", screen: <DashboardPage />, withPayment: false },
  { name: "Send money", screen: <SendPage />, withPayment: false },
  { name: "Scam questions", screen: <QuestionsPage />, withPayment: true },
  { name: "Payment held", screen: <HeldPage />, withPayment: true },
  { name: "Confirm release", screen: <ConfirmReleasePage />, withPayment: true },
  { name: "Payment sent", screen: <SentPage />, withPayment: true },
  { name: "Payment cancelled", screen: <CancelledPage />, withPayment: false },
  { name: "Check a message", screen: <CheckPage />, withPayment: false },
];

const SMALL = new Set(["xs", "sm"]);

function smallElements(container: HTMLElement): string[] {
  const found = container.querySelectorAll<HTMLElement>(
    ".mantine-Text-root, .mantine-Button-root, .mantine-Badge-root",
  );
  return Array.from(found)
    .filter((el) => SMALL.has(el.getAttribute("data-size") ?? ""))
    .map((el) => `${el.getAttribute("data-size")}: ${el.textContent}`);
}

describe("Text size", () => {
  for (const { name, screen: ui, withPayment } of SCREENS) {
    it(`UP-01: ${name} has no Text, Button, or Badge at size sm or xs`, () => {
      const { container } = renderScreen(ui, withPayment ? NEW_PAYEE_PAYMENT : null);

      expect(smallElements(container)).toEqual([]);
    });
  }

  it("UP-01: the check results have no small text, and their badges are 18px", async () => {
    const user = userEvent.setup();
    const { container } = renderScreen(<CheckPage />);

    await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("What we found");

    expect(smallElements(container)).toEqual([]);
    const badges = container.querySelectorAll<HTMLElement>(".mantine-Badge-root");
    expect(badges.length).toBeGreaterThan(0);
    for (const badge of badges) {
      expect(badge.style.fontSize).toBe("var(--mantine-font-size-md)");
    }
  });

  it("UP-01: input helper text is 18px", () => {
    const { container } = renderScreen(<CheckPage />);

    const description = container.querySelector<HTMLElement>(".mantine-InputWrapper-description");
    expect(description).not.toBeNull();
    expect(description?.style.fontSize).toBe("var(--mantine-font-size-md)");
  });

  it("UP-01: input error text is 18px", async () => {
    const user = userEvent.setup();
    const { container } = renderScreen(<CheckPage />);

    await user.click(screen.getByRole("button", { name: "Check this message" }));

    const error = container.querySelector<HTMLElement>(".mantine-InputWrapper-error");
    expect(error).not.toBeNull();
    expect(error?.style.fontSize).toBe("var(--mantine-font-size-md)");
  });
});
