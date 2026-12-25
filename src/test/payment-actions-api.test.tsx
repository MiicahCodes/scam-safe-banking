import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerCheck, failed, ok, paymentView, UNREACHABLE } from "./apiFixtures";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";

// SS-10.5, SS-10.6, SS-10.7: the buttons on the held, confirm-release, and check screens call the API.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api");

const user = userEvent.setup();
const HELD = { paymentStatus: "held" as const };

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
  vi.mocked(api.releasePayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
});

async function checkSuspiciousMessage() {
  await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
  await user.click(screen.getByRole("button", { name: "Check this message" }));
  return screen.findByRole("button", { name: "Cancel my held payment" });
}

describe("Release anyway", () => {
  it("SS-10.5: from the held screen after the questions, releases the payment by id and goes to /sent", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
    expect(api.releasePayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.5: from the held screen after a suspicious message, goes to /confirm-release without releasing", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    expect(router.push).toHaveBeenCalledWith("/confirm-release");
    expect(api.releasePayment).not.toHaveBeenCalled();
  });

  it("SS-10.5: Send the payment anyway on the confirm-release screen releases the payment by id", async () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Send the payment anyway" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
    expect(api.releasePayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.7: a failed release on the held screen shows the message and stays put", async () => {
    vi.mocked(api.releasePayment).mockResolvedValue(failed(UNREACHABLE));
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText(/Your payment to Alex Rivera for \$600\.00 has been paused\./)).toBeInTheDocument();
  });

  it("SS-10.7: a failed release on the confirm-release screen shows the server's message and stays put", async () => {
    vi.mocked(api.releasePayment).mockResolvedValue(failed("That payment can't be released right now."));
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Send the payment anyway" }));
    expect(await screen.findByText("That payment can't be released right now.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send the payment anyway" })).toBeInTheDocument();
  });
});

describe("Cancel payment", () => {
  it("SS-10.6: on the held screen, cancels the payment by id and goes to /cancelled", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
    expect(api.cancelPayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.6: on the confirm-release screen, cancels the payment by id and goes to /cancelled", async () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
    expect(api.cancelPayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.6: on the check screen, cancels the held payment by id and goes to /cancelled", async () => {
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "questions" });
    await user.click(await checkSuspiciousMessage());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
    expect(api.cancelPayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.7: a failed cancel on the held screen shows the message and stays put", async () => {
    vi.mocked(api.cancelPayment).mockResolvedValue(failed(UNREACHABLE));
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Release anyway" })).toBeInTheDocument();
  });

  it("SS-10.7: a failed cancel on the confirm-release screen shows the message and stays put", async () => {
    vi.mocked(api.cancelPayment).mockResolvedValue(failed(UNREACHABLE));
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("SS-10.7: a failed cancel on the check screen shows the message, stays put, and keeps the result", async () => {
    vi.mocked(api.cancelPayment).mockResolvedValue(failed(UNREACHABLE));
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { ...HELD, holdReason: "questions" });
    await user.click(await checkSuspiciousMessage());
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText("This message shows warning signs")).toBeInTheDocument();
  });
});
