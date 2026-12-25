import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { PrototypeProvider, usePrototype } from "../lib/prototypeState";
import type { CurrentPayment } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

// UP-12 and UP-17: starting or clearing a payment resets everything that belongs to it,
// so answers and check results from one payment never carry over to the next.

const FIRST: CurrentPayment = { id: "pay-1", payee: "Alex Rivera", amountCents: 60_000, memo: "", isNewPayee: true };
const SECOND: CurrentPayment = { id: "pay-2", payee: "Dr. Patel", amountCents: 15_000, memo: "", isNewPayee: false };
const SUSPICIOUS: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };

function Wrapper({ children }: { children: ReactNode }) {
  return <PrototypeProvider>{children}</PrototypeProvider>;
}

const SOME_ANSWERS = { "contacted-first": "yes", pressured: "no" } as const;

/** Puts a payment halfway through the flow: held, with answers and a check result. */
function holdFirstPayment(state: ReturnType<typeof usePrototype>) {
  state.startPayment(FIRST);
  state.holdPayment("suspicious-message");
  state.setAnswers(SOME_ANSWERS);
  state.setMessageCheckResult(SUSPICIOUS);
}

const EMPTY_ANSWERS = {};

describe("Shared prototype state", () => {
  it("UP-12: starting a new payment resets status, hold reason, answers, and check result", () => {
    const { result } = renderHook(() => usePrototype(), { wrapper: Wrapper });
    act(() => holdFirstPayment(result.current));

    act(() => result.current.startPayment(SECOND));

    expect(result.current.currentPayment).toEqual(SECOND);
    expect(result.current.paymentStatus).toBe("none");
    expect(result.current.holdReason).toBeNull();
    expect(result.current.answers).toEqual(EMPTY_ANSWERS);
    expect(result.current.messageCheckResult).toBeNull();
  });

  it("UP-17: clearing the payment resets everything, including the payment itself", () => {
    const { result } = renderHook(() => usePrototype(), { wrapper: Wrapper });
    act(() => holdFirstPayment(result.current));

    act(() => result.current.clearPayment());

    expect(result.current.currentPayment).toBeNull();
    expect(result.current.paymentStatus).toBe("none");
    expect(result.current.holdReason).toBeNull();
    expect(result.current.answers).toEqual(EMPTY_ANSWERS);
    expect(result.current.messageCheckResult).toBeNull();
  });

  it("UP-12: answers are kept while the same payment is in progress", () => {
    const { result } = renderHook(() => usePrototype(), { wrapper: Wrapper });

    act(() => {
      result.current.startPayment(FIRST);
    });
    act(() => result.current.setAnswers(SOME_ANSWERS));
    act(() => result.current.setMessageCheckResult(SUSPICIOUS));

    expect(result.current.answers).toEqual(SOME_ANSWERS);
    expect(result.current.messageCheckResult).toEqual(SUSPICIOUS);
  });

  it("UP-12: changing one answer does not change the others", () => {
    const { result } = renderHook(() => usePrototype(), { wrapper: Wrapper });
    act(() => result.current.startPayment(FIRST));

    act(() => result.current.setAnswers({ "contacted-first": "no", pressured: "yes" }));
    act(() => result.current.setAnswers({ ...result.current.answers, "contacted-first": "yes" }));

    expect(result.current.answers).toEqual({ "contacted-first": "yes", pressured: "yes" });
  });
});
