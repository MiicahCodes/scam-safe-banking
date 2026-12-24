import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { PrototypeProvider } from "../lib/prototypeState";
import { useRequirePayment } from "../lib/useRequirePayment";
import { NEW_PAYEE_PAYMENT } from "./renderScreen";
import type { CurrentPayment } from "../types/payment";

// UP-08c: one hook sends the user back to /send when no payment is in progress.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function withPayment(payment: CurrentPayment | null) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <PrototypeProvider initialPayment={payment}>{children}</PrototypeProvider>;
  };
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
});

describe("useRequirePayment", () => {
  it("UP-08c: redirects to /send and returns null when there is no payment", () => {
    const { result } = renderHook(() => useRequirePayment(), { wrapper: withPayment(null) });

    expect(result.current).toBeNull();
    expect(router.replace).toHaveBeenCalledWith("/send");
  });

  it("UP-08c: returns the payment and does not redirect when one is in progress", () => {
    const { result } = renderHook(() => useRequirePayment(), {
      wrapper: withPayment(NEW_PAYEE_PAYMENT),
    });

    expect(result.current).toEqual(NEW_PAYEE_PAYMENT);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
