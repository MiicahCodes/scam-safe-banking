import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";
import * as api from "../lib/api";
import { ok, paymentView } from "./apiFixtures";

// UP-15 to UP-18: what the buttons on the held and confirm-release screens do.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@/lib/api");

const user = userEvent.setup();

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.releasePayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
});

describe("Payment held screen", () => {
  it("UP-15: shows the payee and amount, the three options, and the bank number", () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    expect(screen.getByText(/Your payment to Alex Rivera for \$600\.00 has been paused\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Release anyway" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel payment" })).toBeInTheDocument();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
  });

  it("UP-16: Release anyway after the questions goes straight to /sent", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Release anyway" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("UP-16: Release anyway after a suspicious message goes to /confirm-release first", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    await user.click(screen.getByRole("button", { name: "Release anyway" }));

    expect(router.push).toHaveBeenCalledWith("/confirm-release");
  });

  it("UP-16: a suspicious message hold says we have no record of sending it", () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    expect(
      screen.getByText("You checked a message and we have no record of sending it."),
    ).toBeInTheDocument();
  });

  it("UP-17: Cancel payment goes to /cancelled", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
  });

  it("UP-17: Cancel payment clears the payment, so a guarded screen sends the user back to /send", async () => {
    const { showScreen } = renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
    router.replace.mockClear();
    showScreen(<ConfirmReleasePage />);

    expect(router.replace).toHaveBeenCalledWith("/send");
  });
});

describe("Confirm release screen", () => {
  it("UP-18: says we have no record of that message and offers the call us option", () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    expect(screen.getByText("We have no record of that message")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Call us first" })).toBeInTheDocument();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
  });

  it("UP-18: Send the payment anyway goes to /sent", async () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    await user.click(screen.getByRole("button", { name: "Send the payment anyway" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("UP-18: Cancel payment goes to /cancelled", async () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
  });
});
