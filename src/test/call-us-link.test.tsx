import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import { BANK_PHONE_NUMBER } from "../lib/bank";
import CheckPage from "../app/check/page";

// UP-21: the "Call us" button in a suspicious check result actually calls the bank.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

describe("Call us in the check result", () => {
  it("UP-21: Call us is a link that dials the bank number", async () => {
    const user = userEvent.setup();
    renderScreen(<CheckPage />);

    await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("This message shows warning signs");

    const callUs = screen.getByRole("link", { name: "Call us" });
    expect(callUs).toHaveAttribute("href", `tel:${BANK_PHONE_NUMBER.replace(/\D/g, "")}`);
  });
});
