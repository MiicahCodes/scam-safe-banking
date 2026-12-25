import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { heightInPixels } from "./css";
import { YesNoQuestion } from "../components/YesNoQuestion";
import SendPage from "../app/send/page";
import CheckPage from "../app/check/page";
import DashboardPage from "../app/page";
import userEvent from "@testing-library/user-event";
import { ACCOUNT, checkResult, ok } from "./apiFixtures";
import { NEW_PAYEE_PAYMENT } from "./renderScreen";
import * as api from "../lib/api";

// UP-01: every interactive element is at least 44px tall, and its text is 18px or larger.
// jsdom has no layout, so these tests read the sizes the theme sets on each element.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

beforeEach(() => {
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
});

describe("Yes/No options", () => {
  it("UP-01: each option is at least 44px tall", () => {
    const { container } = renderScreen(
      <YesNoQuestion text="Is this a test?" value={null} onChange={() => {}} />,
    );

    const labels = container.querySelectorAll<HTMLElement>(".mantine-SegmentedControl-label");
    expect(labels).toHaveLength(2);
    for (const label of labels) {
      expect(heightInPixels(label.style.minHeight), `"${label.textContent}" min-height`).toBeGreaterThanOrEqual(44);
    }
  });

  it("UP-01: each option uses 18px text or larger", () => {
    const { container } = renderScreen(
      <YesNoQuestion text="Is this a test?" value={null} onChange={() => {}} />,
    );

    const labels = container.querySelectorAll<HTMLElement>(".mantine-SegmentedControl-label");
    for (const label of labels) {
      expect(label.style.fontSize, `"${label.textContent}" font size`).toMatch(
        /font-size-(md|lg|xl)\)/,
      );
    }
  });
});

describe("Back links", () => {
  it("UP-01: the back link on Send money is at least 44px tall", () => {
    renderScreen(<SendPage />);

    const link = screen.getByRole("link", { name: /Back to account/ });

    expect(heightInPixels(link.style.minHeight), "back link min-height").toBeGreaterThanOrEqual(44);
  });

  it("UP-05: the back link on Check a message is at least 44px tall", () => {
    renderScreen(<CheckPage />);

    const link = screen.getByRole("link", { name: /Back to account/ });

    expect(heightInPixels(link.style.minHeight), "back link min-height").toBeGreaterThanOrEqual(44);
  });
});

describe("Check a message", () => {
  it("CM-11.9: Check this message, Call us, and Cancel my held payment are at least 44px tall", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue(
      ok({ check: checkResult({ codeVerdict: "no-record", sentAt: undefined, subject: undefined }) }),
    );
    const user = userEvent.setup();
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { paymentStatus: "held" });
    const check = screen.getByRole("button", { name: "Check this message" });
    expect(heightInPixels(check.style.minHeight), "Check this message min-height").toBeGreaterThanOrEqual(44);
    await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
    await user.click(check);
    const call = await screen.findByRole("link", { name: "Call us" });
    const cancel = screen.getByRole("button", { name: "Cancel my held payment" });
    expect(heightInPixels(call.style.minHeight), "Call us min-height").toBeGreaterThanOrEqual(44);
    expect(heightInPixels(cancel.style.minHeight), "Cancel min-height").toBeGreaterThanOrEqual(44);
  });
});

describe("Dashboard", () => {
  it("SS-12.1: the Reset demo button is at least 44px tall", async () => {
    renderScreen(<DashboardPage />);

    const button = await screen.findByRole("button", { name: "Reset demo" });

    expect(heightInPixels(button.style.minHeight), "Reset demo min-height").toBeGreaterThanOrEqual(44);
  });

  it("SS-11.5: the Try again button is at least 44px tall", async () => {
    vi.mocked(api.getAccount).mockResolvedValue({ ok: false, message: "Down." });
    renderScreen(<DashboardPage />);

    const button = await screen.findByRole("button", { name: "Try again" });

    expect(heightInPixels(button.style.minHeight), "Try again min-height").toBeGreaterThanOrEqual(44);
  });
});
