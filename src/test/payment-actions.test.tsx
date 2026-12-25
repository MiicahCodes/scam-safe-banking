import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import HeldPage from "../app/held/page";
import QuestionsPage from "../app/questions/page";
import * as api from "../lib/api";
import { ok, paymentView } from "./apiFixtures";

// UP-15 to UP-18: what the buttons on the held screen and its confirm dialog do.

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

    expect(screen.getByRole("heading", { name: "We're holding this payment" })).toBeInTheDocument();
    expect(screen.getByText("Alex Rivera")).toBeInTheDocument();
    expect(screen.getByText("$600.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Release anyway" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel payment" })).toBeInTheDocument();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
  });

  it("UP-16: Release anyway after the questions goes straight to /sent", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Release anyway" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("UP-16: Release anyway after a suspicious message opens the confirm dialog and goes nowhere", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    expect(await screen.findByRole("dialog", { name: "Are you sure?" })).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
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
    showScreen(<QuestionsPage />);

    expect(router.replace).toHaveBeenCalledWith("/send");
  });
});

describe("Confirm dialog", () => {
  async function openDialog() {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    return screen.findByRole("dialog", { name: "Are you sure?" });
  }

  it("UP-18: says we have no record of that message and the call us option is still on the page", async () => {
    const dialog = await openDialog();
    expect(within(dialog).getByText(/does not match anything we sent you/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Call us first/ })).toBeInTheDocument();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
  });

  it("UP-18: Yes, send goes to /sent", async () => {
    const dialog = await openDialog();
    await user.click(within(dialog).getByRole("button", { name: "Yes, send $600.00" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("UP-18: Cancel payment goes to /cancelled", async () => {
    await openDialog();
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
  });
});
