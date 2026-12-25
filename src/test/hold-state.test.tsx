import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { PrototypeProvider, usePrototype } from "../lib/prototypeState";
import { usePaymentActions } from "../lib/usePaymentActions";
import { useScamQuestions } from "../lib/useScamQuestions";
import { QUESTIONS } from "../lib/questions";
import { NEW_PAYEE_PAYMENT } from "./renderScreen";
import * as api from "../lib/api";
import { ok, paymentView } from "./apiFixtures";
import type { Answers, HoldReason, PaymentStatus } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

// UP-16, UP-17: the status and the hold reason belong together. A held payment has both,
// and a payment that is released or cancelled keeps neither.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

beforeEach(() => {
  vi.mocked(api.releasePayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
  vi.mocked(api.submitAnswers).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
});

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
  it("UP-16: Release anyway marks the payment sent and clears the hold reason", async () => {
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });

    await act(async () => {
      result.current.actions.release();
    });

    expect(result.current.state.paymentStatus).toBe("sent");
    expect(result.current.state.holdReason).toBeNull();
  });

  it("UP-18: Send the payment anyway marks the payment sent and clears the hold reason", async () => {
    const { result } = setup({ holdReason: "suspicious-message", paymentStatus: "held" });

    await act(async () => {
      result.current.actions.sendAnyway();
    });

    expect(result.current.state.paymentStatus).toBe("sent");
    expect(result.current.state.holdReason).toBeNull();
  });

  it("UP-17: Cancel payment clears the status, the hold reason, and the payment", async () => {
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });

    await act(async () => {
      result.current.actions.cancel();
    });

    expect(result.current.state.paymentStatus).toBe("none");
    expect(result.current.state.holdReason).toBeNull();
    expect(result.current.state.currentPayment).toBeNull();
  });

  it("UP-11: holding a payment after the questions sets the status and the reason together", async () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    vi.mocked(api.submitAnswers).mockResolvedValue(
      ok({ payment: paymentView({ status: "held", holdReason: "questions" }) }),
    );
    act(() => result.current.state.setAnswers(answerEvery("no", { pressured: "yes" })));

    await act(async () => {
      result.current.questions.submit();
    });

    expect(result.current.state.paymentStatus).toBe("held");
    expect(result.current.state.holdReason).toBe("questions");
  });

  it("UP-10: letting a payment through after the questions leaves no hold reason", async () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.state.setAnswers(answerEvery("no")));

    await act(async () => {
      result.current.questions.submit();
    });

    expect(result.current.state.paymentStatus).toBe("sent");
    expect(result.current.state.holdReason).toBeNull();
  });
});

const SUSPICIOUS: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };

describe("What the server returns decides the state", () => {
  it("SS-10.8: a suspicious-message hold from the server is kept as the hold reason", async () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    vi.mocked(api.submitAnswers).mockResolvedValue(
      ok({ payment: paymentView({ status: "held", holdReason: "suspicious-message" }) }),
    );
    act(() => result.current.state.setAnswers(answerEvery("no")));
    await act(async () => {
      result.current.questions.submit();
    });
    expect(result.current.state.paymentStatus).toBe("held");
    expect(result.current.state.holdReason).toBe("suspicious-message");
  });

  it("CM-11.8: the questions send the payment id, the answers, and the id of the stored message check", async () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    const answers = answerEvery("no");
    act(() => result.current.state.setAnswers(answers));
    act(() => result.current.state.setMessageCheckResult(SUSPICIOUS));
    await act(async () => {
      result.current.questions.submit();
    });
    expect(api.submitAnswers).toHaveBeenCalledWith("pay-1", answers, "check-1");
  });

  it("SS-10.4: with no message checked, the questions send null as the message check", async () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.state.setAnswers(answerEvery("no")));
    await act(async () => {
      result.current.questions.submit();
    });
    expect(api.submitAnswers).toHaveBeenCalledWith("pay-1", answerEvery("no"), null);
  });

  it("SS-10.5: Release anyway after the questions releases the payment by id", async () => {
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });
    await act(async () => {
      result.current.actions.release();
    });
    expect(api.releasePayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.5: Release anyway after a suspicious message does not release yet", async () => {
    const { result } = setup({ holdReason: "suspicious-message", paymentStatus: "held" });
    await act(async () => {
      result.current.actions.release();
    });
    expect(api.releasePayment).not.toHaveBeenCalled();
    expect(result.current.state.paymentStatus).toBe("held");
  });

  it("SS-10.6: Cancel payment cancels the payment by id", async () => {
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });
    await act(async () => {
      result.current.actions.cancel();
    });
    expect(api.cancelPayment).toHaveBeenCalledWith("pay-1");
  });

  it("SS-10.7: a failed release keeps the payment held and exposes the message", async () => {
    vi.mocked(api.releasePayment).mockResolvedValue({ ok: false, message: "Nope" });
    const { result } = setup({ holdReason: "questions", paymentStatus: "held" });
    await act(async () => {
      result.current.actions.release();
    });
    expect(result.current.state.paymentStatus).toBe("held");
    expect(result.current.state.holdReason).toBe("questions");
    expect(result.current.state.currentPayment).not.toBeNull();
  });

  it("SS-10.7: a failed question submit keeps the answers and the check result", async () => {
    vi.mocked(api.submitAnswers).mockResolvedValue({ ok: false, message: "Nope" });
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.state.setAnswers(answerEvery("no")));
    act(() => result.current.state.setMessageCheckResult(SUSPICIOUS));
    await act(async () => {
      result.current.questions.submit();
    });
    expect(result.current.state.paymentStatus).toBe("none");
    expect(result.current.state.answers).toEqual(answerEvery("no"));
    expect(result.current.state.messageCheckResult).toEqual(SUSPICIOUS);
  });

  it("SS-13.2: changing the first answer from Yes to No clears the stored check result", () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.questions.setAnswer("contacted-first", "yes"));
    act(() => result.current.state.setMessageCheckResult(SUSPICIOUS));
    act(() => result.current.questions.setAnswer("contacted-first", "no"));
    expect(result.current.state.messageCheckResult).toBeNull();
  });

  it("SS-13.2: changing a different answer keeps the stored check result", () => {
    const { result } = setup({ holdReason: null, paymentStatus: "none" });
    act(() => result.current.questions.setAnswer("contacted-first", "yes"));
    act(() => result.current.state.setMessageCheckResult(SUSPICIOUS));
    act(() => result.current.questions.setAnswer("pressured", "no"));
    expect(result.current.state.messageCheckResult).toEqual(SUSPICIOUS);
  });
});
