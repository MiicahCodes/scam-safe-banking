"use client";

// Shared prototype state across all screens.
// Uses React context — no localStorage, no URL params, no server.
//
// Wrap the app with <PrototypeProvider> in layout.tsx (or the nearest
// client boundary) so every page can read and update the payment state.

import { createContext, useContext, useState, ReactNode } from "react";
import type { CurrentPayment, HoldReason, PaymentStatus } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

interface PrototypeState {
  currentPayment: CurrentPayment | null;
  paymentStatus: PaymentStatus;
  holdReason: HoldReason;
  messageCheckResult: MessageCheckResult | null;
  setCurrentPayment: (payment: CurrentPayment) => void;
  setPaymentStatus: (status: PaymentStatus) => void;
  setHoldReason: (reason: HoldReason) => void;
  setMessageCheckResult: (result: MessageCheckResult | null) => void;
  /** Resets all payment-related state back to initial values. */
  clearPayment: () => void;
}

const PrototypeContext = createContext<PrototypeState | null>(null);

export function PrototypeProvider({
  children,
  initialPayment = null,
}: {
  children: ReactNode;
  /** Lets a test start with a payment in progress, as if the Send money form had run. */
  initialPayment?: CurrentPayment | null;
}) {
  const [currentPayment, setCurrentPayment] = useState<CurrentPayment | null>(initialPayment);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("none");
  const [holdReason, setHoldReason] = useState<HoldReason>(null);
  const [messageCheckResult, setMessageCheckResult] = useState<MessageCheckResult | null>(null);

  function clearPayment() {
    setCurrentPayment(null);
    setPaymentStatus("none");
    setHoldReason(null);
    setMessageCheckResult(null);
  }

  return (
    <PrototypeContext.Provider
      value={{
        currentPayment,
        paymentStatus,
        holdReason,
        messageCheckResult,
        setCurrentPayment,
        setPaymentStatus,
        setHoldReason,
        setMessageCheckResult,
        clearPayment,
      }}
    >
      {children}
    </PrototypeContext.Provider>
  );
}

/**
 * Returns the prototype state from the nearest PrototypeProvider.
 * Throws if used outside the provider — a programming error, not a runtime one.
 */
export function usePrototype(): PrototypeState {
  const ctx = useContext(PrototypeContext);
  if (!ctx) {
    throw new Error("usePrototype must be used within a PrototypeProvider");
  }
  return ctx;
}
