import { describe, it, expect } from "vitest";
import { validatePayment } from "../lib/validatePayment";

// These tests cover UP-07, UP-08, UP-08a, UP-08b.

const BALANCE = 1_245_000; // $12,450.00 in cents

describe("validatePayment — payee validation", () => {
  it("UP-07: blank payee returns a payee error", () => {
    const error = validatePayment({ payee: "", amountCents: 100, balanceCents: BALANCE });
    expect(error).toEqual({
      field: "payee",
      message: "Please choose who you're paying.",
    });
  });

  it("UP-07: whitespace-only payee returns a payee error", () => {
    const error = validatePayment({ payee: "   ", amountCents: 100, balanceCents: BALANCE });
    expect(error?.field).toBe("payee");
  });
});

describe("validatePayment — amount validation", () => {
  it("UP-08a: NaN amount returns an amount error", () => {
    const error = validatePayment({ payee: "Dr. Patel", amountCents: NaN, balanceCents: BALANCE });
    expect(error).toEqual({
      field: "amount",
      message: "Please enter a valid amount.",
    });
  });

  it("UP-08: zero amount returns an amount error", () => {
    const error = validatePayment({ payee: "Dr. Patel", amountCents: 0, balanceCents: BALANCE });
    expect(error).toEqual({
      field: "amount",
      message: "Please enter an amount greater than zero.",
    });
  });

  it("UP-08: negative amount returns an amount error", () => {
    const error = validatePayment({ payee: "Dr. Patel", amountCents: -100, balanceCents: BALANCE });
    expect(error?.field).toBe("amount");
    expect(error?.message).toBe("Please enter an amount greater than zero.");
  });

  it("UP-08b: amount exactly equal to balance is allowed", () => {
    const error = validatePayment({ payee: "Dr. Patel", amountCents: BALANCE, balanceCents: BALANCE });
    expect(error).toBeNull();
  });

  it("UP-08b: amount one cent over balance returns an amount error", () => {
    const error = validatePayment({ payee: "Dr. Patel", amountCents: BALANCE + 1, balanceCents: BALANCE });
    expect(error).toEqual({
      field: "amount",
      message: "You don't have enough in your account for this payment.",
    });
  });

  it("UP-08b: amount well over balance returns an amount error", () => {
    const error = validatePayment({ payee: "Dr. Patel", amountCents: 999_999_999, balanceCents: BALANCE });
    expect(error?.field).toBe("amount");
  });
});

describe("validatePayment — valid input", () => {
  it("UP-06: returns null when payee is set and amount is positive and within balance", () => {
    const error = validatePayment({ payee: "Water board", amountCents: 8_900, balanceCents: BALANCE });
    expect(error).toBeNull();
  });

  it("UP-06: payee validation takes priority over amount validation", () => {
    const error = validatePayment({ payee: "", amountCents: NaN, balanceCents: BALANCE });
    expect(error?.field).toBe("payee");
  });
});
