import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";
import QuestionsPage from "../app/questions/page";
import CheckPage from "../app/check/page";

// UP-01: alert titles and alert text are 18px or larger.
// Mantine sets alert text to 16px, so the theme has to set it.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const BASE_SIZE = "var(--mantine-font-size-md)";

function alertTextElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(".mantine-Alert-title, .mantine-Alert-message"),
  );
}

function expectAllAtLeastBaseSize(elements: HTMLElement[]) {
  expect(elements.length).toBeGreaterThan(0);
  for (const element of elements) {
    expect(element.style.fontSize, `alert text "${element.textContent}"`).toBe(BASE_SIZE);
  }
}

describe("Alert text size", () => {
  it("UP-01: the held screen alert title and text are 18px", () => {
    const { container } = renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    expectAllAtLeastBaseSize(alertTextElements(container));
  });

  it("UP-01: the confirm-release alert title and text are 18px", () => {
    const { container } = renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, {
      holdReason: "suspicious-message",
    });

    expectAllAtLeastBaseSize(alertTextElements(container));
  });

  it("UP-01: the inline check offer on the questions screen is 18px", async () => {
    const { container } = renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    const firstQuestion = screen.getAllByRole("radiogroup")[0];

    await userEvent.setup().click(within(firstQuestion).getByText("Yes"));

    expectAllAtLeastBaseSize(alertTextElements(container));
  });

  it("UP-01: the warning in a suspicious check result is 18px", async () => {
    const user = userEvent.setup();
    const { container } = renderScreen(<CheckPage />);

    await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("This message shows warning signs");

    expectAllAtLeastBaseSize(alertTextElements(container));
  });
});
