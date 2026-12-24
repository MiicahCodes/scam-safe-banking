import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import SentPage from "../app/sent/page";
import CancelledPage from "../app/cancelled/page";

// UP-18a and UP-18b: what the Payment sent and Payment cancelled screens show.

describe("Payment sent screen", () => {
  it("UP-18b: shows the payee and the amount", () => {
    renderScreen(<SentPage />, NEW_PAYEE_PAYMENT);

    expect(screen.getByRole("heading", { name: "Payment sent" })).toBeInTheDocument();
    expect(
      screen.getByText("Your payment of $600.00 to Alex Rivera has been sent."),
    ).toBeInTheDocument();
  });

  it("UP-18b: still confirms the payment when the payment details are gone", () => {
    renderScreen(<SentPage />);

    expect(screen.getByText("Your payment has been sent.")).toBeInTheDocument();
  });

  it("UP-18b: has a Back to account button that goes to the Dashboard", () => {
    renderScreen(<SentPage />, NEW_PAYEE_PAYMENT);

    expect(screen.getByRole("link", { name: "Back to account" })).toHaveAttribute("href", "/");
  });
});

describe("Payment cancelled screen", () => {
  it("UP-18a: says nothing was sent", () => {
    renderScreen(<CancelledPage />);

    expect(screen.getByRole("heading", { name: "Payment cancelled" })).toBeInTheDocument();
    expect(screen.getByText("Payment cancelled — nothing was sent.")).toBeInTheDocument();
  });

  it("UP-18a: shows no payment details", () => {
    renderScreen(<CancelledPage />, NEW_PAYEE_PAYMENT);

    expect(screen.queryByText(/Alex Rivera/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\$600\.00/)).not.toBeInTheDocument();
  });

  it("UP-18a: has a Back to account button that goes to the Dashboard", () => {
    renderScreen(<CancelledPage />);

    expect(screen.getByRole("link", { name: "Back to account" })).toHaveAttribute("href", "/");
  });
});
