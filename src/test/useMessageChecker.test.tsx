import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { PrototypeProvider, usePrototype } from "../lib/prototypeState";
import { useMessageChecker } from "../lib/useMessageChecker";
import { NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerCheck, paymentView } from "./apiFixtures";
import * as api from "../lib/api";
import type { PaymentStatus } from "../types/payment";

// UP-19, UP-20, UP-21: the message check form's behavior, without any screen around it.

const calls = vi.hoisted(() => [] as string[]);
vi.mock("@/lib/api");
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (path: string) => calls.push(`push ${path}`),
    replace: (path: string) => calls.push(`replace ${path}`),
  }),
}));

function setup(paymentStatus: PaymentStatus = "none") {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <PrototypeProvider
        initialPayment={paymentStatus === "held" ? NEW_PAYEE_PAYMENT : null}
        initialPaymentStatus={paymentStatus}
      >
        {children}
      </PrototypeProvider>
    );
  }
  return renderHook(() => ({ checker: useMessageChecker(), state: usePrototype() }), {
    wrapper: Wrapper,
  });
}

beforeEach(() => {
  calls.length = 0;
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

describe("useMessageChecker", () => {
  it("UP-20: submitting with no message shows an error and stores no result", async () => {
    const { result } = setup();

    await act(async () => result.current.checker.submit());

    expect(result.current.checker.bodyError).toBe("Please paste the message you want to check.");
    expect(result.current.checker.result).toBeNull();
  });

  it("UP-19: submitting a code with no record stores a suspicious result", async () => {
    const { result } = setup();
    act(() => result.current.checker.setCode("HBL-2026-9999"));
    act(() => result.current.checker.setBody("Pay now"));

    await act(async () => result.current.checker.submit());

    expect(result.current.checker.result?.codeVerdict).toBe("no-record");
    expect(result.current.checker.isSuspicious).toBe(true);
    expect(result.current.checker.bodyError).toBeNull();
  });

  it("UP-19: submitting a code we sent stores a result that is not suspicious", async () => {
    const { result } = setup();
    act(() => result.current.checker.setCode("HBL-2026-0892"));
    act(() => result.current.checker.setBody("Your statement is ready"));

    await act(async () => result.current.checker.submit());

    expect(result.current.checker.result?.codeVerdict).toBe("sent");
    expect(result.current.checker.isSuspicious).toBe(false);
  });

  it("UP-19: the result is kept in shared state so other screens can use it", async () => {
    const { result } = setup();
    act(() => result.current.checker.setBody("Pay now"));

    await act(async () => result.current.checker.submit());

    expect(result.current.state.messageCheckResult?.codeVerdict).toBe("no-code");
  });

  it("UP-19: submit stops the browser from reloading the page", async () => {
    const { result } = setup();
    const preventDefault = vi.fn();

    await act(async () => result.current.checker.submit({ preventDefault } as never));

    expect(preventDefault).toHaveBeenCalled();
  });

  it("UP-21: knows when a payment is held", () => {
    expect(setup("held").result.current.checker.hasHeldPayment).toBe(true);
    expect(setup("none").result.current.checker.hasHeldPayment).toBe(false);
  });

  it("UP-21: cancelling a held payment goes to /cancelled and clears the payment", async () => {
    vi.mocked(api.cancelPayment).mockResolvedValue({
      ok: true,
      data: { payment: paymentView({ status: "cancelled" }) },
    });
    const { result } = setup("held");

    await act(async () => {
      await result.current.checker.cancel();
    });

    expect(calls).toEqual(["push /cancelled"]);
    expect(result.current.state.currentPayment).toBeNull();
  });
});
