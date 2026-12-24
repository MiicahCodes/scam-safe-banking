import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerQuestion } from "./answerQuestion";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";
import QuestionsPage from "../app/questions/page";

// UP-17, UP-18, UP-08c: each button sends the customer to one place. The guard that sends people
// back to /send when no payment is in progress must not also fire while a screen is being left.

const calls = vi.hoisted(() => [] as string[]);
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (path: string) => calls.push(`push ${path}`),
    replace: (path: string) => calls.push(`replace ${path}`),
  }),
}));

const user = userEvent.setup();

beforeEach(() => {
  calls.length = 0;
});

describe("Where each button goes", () => {
  it("UP-17: Cancel payment on the held screen goes only to /cancelled", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));

    expect(calls).toEqual(["push /cancelled"]);
  });

  it("UP-18: Cancel payment on the confirm-release screen goes only to /cancelled", async () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    await user.click(screen.getByRole("button", { name: "Cancel payment" }));

    expect(calls).toEqual(["push /cancelled"]);
  });

  it("UP-16: Release anyway after the questions goes only to /sent", async () => {
    renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });

    await user.click(screen.getByRole("button", { name: "Release anyway" }));

    expect(calls).toEqual(["push /sent"]);
  });

  it("UP-18: Send the payment anyway goes only to /sent", async () => {
    renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" });

    await user.click(screen.getByRole("button", { name: "Send the payment anyway" }));

    expect(calls).toEqual(["push /sent"]);
  });

  it("UP-10: Continue with every answer No goes only to /sent", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    for (let i = 0; i < 4; i++) await answerQuestion(i, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(calls).toEqual(["push /sent"]);
  });

  it("UP-11: Continue with a Yes answer goes only to /held", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerQuestion(0, "No");
    await answerQuestion(1, "Yes");
    await answerQuestion(2, "No");
    await answerQuestion(3, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(calls).toEqual(["push /held"]);
  });
});
