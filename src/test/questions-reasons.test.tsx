import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import QuestionsPage from "../app/questions/page";

// UP-09a: the Scam questions screen tells the user why the payment was paused.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("Scam questions screen — why the payment was paused", () => {
  it("SS-10.8: the reasons shown are the ones in state, not ones worked out from the payment", async () => {
    // The payment would pass the old browser rule, so only the state can explain the pause.
    renderScreen(
      <QuestionsPage />,
      { ...NEW_PAYEE_PAYMENT, isNewPayee: false, amountCents: 1_000, memo: "" },
      { pauseReasons: [{ kind: "memo-keyword", keyword: "bitcoin" }] },
    );
    expect(await screen.findByText('The note mentions "bitcoin".')).toBeInTheDocument();
  });

  it("SS-10.8: no reasons in state shows no 'Why we're asking' list", () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    expect(screen.queryByText("Why we're asking")).not.toBeInTheDocument();
  });

  it("UP-09a: a new payee with amount ≥ $500 shows the new-payee reason", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT, {
      pauseReasons: [{ kind: "new-payee-large-amount" }],
    });

    expect(
      await screen.findByText("You're paying someone new, and the amount is $500 or more."),
    ).toBeInTheDocument();
  });

  it("UP-09a: a keyword in the note shows a reason that names the keyword", async () => {
    renderScreen(
      <QuestionsPage />,
      {
        id: "pay-2",
        payee: "Water Board",
        amountCents: 5_000,
        memo: "buy a gift card",
        isNewPayee: false,
      },
      { pauseReasons: [{ kind: "memo-keyword", keyword: "gift card" }] },
    );

    expect(await screen.findByText('The note mentions "gift card".')).toBeInTheDocument();
    expect(
      screen.queryByText("You're paying someone new, and the amount is $500 or more."),
    ).not.toBeInTheDocument();
  });

  it("UP-09a: when both conditions apply, both reasons are shown", async () => {
    renderScreen(
      <QuestionsPage />,
      { ...NEW_PAYEE_PAYMENT, memo: "urgent" },
      { pauseReasons: [{ kind: "new-payee-large-amount" }, { kind: "memo-keyword", keyword: "urgent" }] },
    );

    expect(
      await screen.findByText("You're paying someone new, and the amount is $500 or more."),
    ).toBeInTheDocument();
    expect(screen.getByText('The note mentions "urgent".')).toBeInTheDocument();
  });
});
