import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerQuestion } from "./answerQuestion";
import HeldPage from "../app/held/page";
import QuestionsPage from "../app/questions/page";
import * as api from "../lib/api";
import { ok, paymentView } from "./apiFixtures";

// UP-17, UP-18, UP-08c: each button sends the customer to one place. The guard that sends people
// back to /send when no payment is in progress must not also fire while a screen is being left.

const calls = vi.hoisted(() => [] as string[]);
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (path: string) => calls.push(`push ${path}`),
    replace: (path: string) => calls.push(`replace ${path}`),
  }),
}));

vi.mock("@/lib/api");

const user = userEvent.setup();

beforeEach(() => {
  calls.length = 0;
  vi.mocked(api.releasePayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
  vi.mocked(api.submitAnswers).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
});

describe("Where each button goes", () => {
  it("UP-17: Cancel payment on the held screen goes only to /cancelled", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));

    await waitFor(() => expect(calls).toEqual(["push /cancelled"]));
  });

  it("UP-18: Cancel payment with the confirm dialog open goes only to /cancelled", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    await screen.findByRole("dialog", { name: "Are you sure?" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));

    await waitFor(() => expect(calls).toEqual(["push /cancelled"]));
  });

  it("UP-16: Release anyway after the questions goes only to /sent", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Release anyway" }));

    await waitFor(() => expect(calls).toEqual(["push /sent"]));
  });

  it("UP-18: Yes, send in the confirm dialog goes only to /sent", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    const dialog = await screen.findByRole("dialog", { name: "Are you sure?" });
    await user.click(within(dialog).getByRole("button", { name: "Yes, send $600.00" }));

    await waitFor(() => expect(calls).toEqual(["push /sent"]));
  });

  it("UP-10: Continue with every answer No goes only to /sent", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    for (let i = 0; i < 4; i++) await answerQuestion(i, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(calls).toEqual(["push /sent"]));
  });

  it("UP-11: Continue with a Yes answer goes only to /held", async () => {
    vi.mocked(api.submitAnswers).mockResolvedValue(
      ok({ payment: paymentView({ status: "held", holdReason: "questions" }) }),
    );
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerQuestion(0, "No");
    await answerQuestion(1, "Yes");
    await answerQuestion(2, "No");
    await answerQuestion(3, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(calls).toEqual(["push /held"]));
  });
});
