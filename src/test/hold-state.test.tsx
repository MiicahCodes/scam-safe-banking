import { describe, it, expect, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { PrototypeProvider, usePrototype } from "../lib/prototypeState";
import { usePaymentActions } from "../lib/usePaymentActions";
import { useScamQuestions } from "../lib/useScamQuestions";
import { QUESTIONS } from "../lib/questions";
import { NEW_PAYEE_PAYMENT } from "./renderScreen";
import type { Answers, HoldReason, PaymentStatus } from "../types/payment";

// UP-16, UP-17: the status and the hold reason belong together. A held payment has both,
// and a payment that is released or cancelled keeps neither.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

function setup(start: { holdReason: HoldReason; paymentStatus: PaymentStatus }) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <PrototypeProvider
        initialPayment={NEW_PAYEE_PAYMENT}
        initialHoldReason={start.holdReason}
        initialPaymentStatus={start.paymentStatus}
      >
        {children}
      </PrototypeProvider>
    );
  }
  return renderHook(
    () => ({
      state: usePrototype(),
      actions: usePaymentActions(),
      questions: useScamQuestions(NEW_PAYEE_PAYMENT),
    }),
    { wrapper: Wrapper },
  );
}

function answerEvery(value: "yes" | "no", except?: Record<string, "yes" | "no">): Answers {
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, except?.[q.id] ?? value]));
}

describe("Status and hold reason together", () => {
  it("UP-16: Release anyway marks the payment sent and clears the hold reason", () => {
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });

    act(() => result.current.actions.release());

    expect(result.current.state.paymentStatus).toBe("sent");
    expect(result.current.state.holdReason).toBeNull();
  });

  it("UP-18: Send the payment anyway marks the payment sent and clears the hold reason", () => {
    const { result } = setup({ holdReason: "suspicious-message", paymentStatus: "held" });

    act(() => result.current.actions.sendAnyway());

    expect(result.current.state.paymentStatus).toBe("sent");
    expect(result.current.state.holdReason).toBeNull();
  });

  it("UP-17: Cancel payment clears the status, the hold reason, and the payment", () => {
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });

    act(() => result.current.actions.cancel());

    expect(result.current.state.paymentStatus).toBe("none");
    expect(result.current.state.holdReason).toBeNull();
    expect(result.current.state.currentPayment).toBeNull();
  });

  it("UP-11: holding a payment after the questions sets the status and the reason together", () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.state.setAnswers(answerEvery("no", { pressured: "yes" })));

    act(() => result.current.questions.submit());

    expect(result.current.state.paymentStatus).toBe("held");
    expect(result.current.state.holdReason).toBe("questions");
  });

  it("UP-10: letting a payment through after the questions leaves no hold reason", () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.state.setAnswers(answerEvery("no")));

    act(() => result.current.questions.submit());

    expect(result.current.state.paymentStatus).toBe("sent");
    expect(result.current.state.holdReason).toBeNull();
  });
});
