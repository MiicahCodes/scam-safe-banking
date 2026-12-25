import { beforeEach, describe, it, expect, vi } from "vitest";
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
import { ACCOUNT, answerCheck, checkResult, ok } from "./apiFixtures";
import * as api from "../lib/api";

// UP-01: all text, including secondary text, renders at 18px or larger.
// Mantine's sm and xs sizes are 16px and 14px, so no text element may use them.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

beforeEach(() => {
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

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

  it("CM-11.9: link and phone findings use 18px text and say what they found in words", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue(
      ok({ check: checkResult({ linkVerdict: "flagged", phoneVerdict: "reported" }) }),
    );
    const user = userEvent.setup();
    const { container } = renderScreen(<CheckPage />);
    await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("What we found");
    expect(container).toHaveTextContent(/flagged as dangerous/);
    expect(container).toHaveTextContent(/reported by other people/);
    expect(smallElements(container)).toEqual([]);
  });

  it("CM-11.9: a failed check shows its error with an icon and 18px text", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue({ ok: false, message: "Down." });
    const user = userEvent.setup();
    const { container } = renderScreen(<CheckPage />);
    await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    const alert = await screen.findByRole("alert");
    expect(alert.querySelector("svg")).not.toBeNull();
    expect(smallElements(container)).toEqual([]);
  });

  it("SS-8.4: the Dashboard's On hold badge and Reset demo help line are 18px", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(
      ok({
        ...ACCOUNT,
        recentPayments: [
          { id: "p-2", payee: "Alex Rivera", amountCents: 60_000, createdAt: "2026-12-23T12:00:00.000Z", status: "held" },
        ],
      }),
    );
    const { container } = renderScreen(<DashboardPage />);
    await screen.findByText("On hold");
    expect(smallElements(container)).toEqual([]);
    const badge = screen.getByText("On hold").closest<HTMLElement>(".mantine-Badge-root");
    expect(badge?.style.fontSize).toBe("var(--mantine-font-size-md)");
    expect(screen.getByText("Puts the demo back the way it started.").getAttribute("data-size")).toBe("md");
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
