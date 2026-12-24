import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import QuestionsPage from "../app/questions/page";

// UP-09a: the Scam questions screen tells the user why the payment was paused.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("Scam questions screen — why the payment was paused", () => {
  it("UP-09a: a new payee with amount ≥ $500 shows the new-payee reason", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);

    expect(
      await screen.findByText("You're paying someone new, and the amount is $500 or more."),
    ).toBeInTheDocument();
  });

  it("UP-09a: a keyword in the note shows a reason that names the keyword", async () => {
    renderScreen(<QuestionsPage />, {
      payee: "Water Board",
      amountCents: 5_000,
      memo: "buy a gift card",
      isNewPayee: false,
    });

    expect(await screen.findByText('The note mentions "gift card".')).toBeInTheDocument();
    expect(
      screen.queryByText("You're paying someone new, and the amount is $500 or more."),
    ).not.toBeInTheDocument();
  });

  it("UP-09a: when both conditions apply, both reasons are shown", async () => {
    renderScreen(<QuestionsPage />, { ...NEW_PAYEE_PAYMENT, memo: "urgent" });

    expect(
      await screen.findByText("You're paying someone new, and the amount is $500 or more."),
    ).toBeInTheDocument();
    expect(screen.getByText('The note mentions "urgent".')).toBeInTheDocument();
  });
});
