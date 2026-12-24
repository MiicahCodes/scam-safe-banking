"use client";

// Shared prototype state across all screens.
// Uses React context — no localStorage, no URL params, no server.
//
// Wrap the app with <PrototypeProvider> in layout.tsx (or the nearest
// client boundary) so every page can read and update the payment state.

import { createContext, useContext, useState, ReactNode } from "react";

export interface CurrentPayment {
  /** Display name of the payee. */
  payee: string;
  /** Amount in cents. */
  amountCents: number;
  memo: string;
  isNewPayee: boolean;
}

export type PaymentStatus = "none" | "held" | "sent" | "cancelled";
export type HoldReason = "questions" | "suspicious-message" | null;
export type MessageCheckVerdict = "sent" | "no-record" | "no-code" | "suspicious-url" | null;

interface PrototypeState {
  currentPayment: CurrentPayment | null;
  paymentStatus: PaymentStatus;
  holdReason: HoldReason;
  messageCheckVerdict: MessageCheckVerdict;
  setCurrentPayment: (payment: CurrentPayment) => void;
  setPaymentStatus: (status: PaymentStatus) => void;
  setHoldReason: (reason: HoldReason) => void;
  setMessageCheckVerdict: (verdict: MessageCheckVerdict) => void;
  /** Resets all payment-related state back to initial values. */
  clearPayment: () => void;
}

const PrototypeContext = createContext<PrototypeState | null>(null);

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [currentPayment, setCurrentPayment] = useState<CurrentPayment | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("none");
  const [holdReason, setHoldReason] = useState<HoldReason>(null);
  const [messageCheckVerdict, setMessageCheckVerdict] = useState<MessageCheckVerdict>(null);

  function clearPayment() {
    setCurrentPayment(null);
    setPaymentStatus("none");
    setHoldReason(null);
    setMessageCheckVerdict(null);
  }

  return (
    <PrototypeContext.Provider
      value={{
        currentPayment,
        paymentStatus,
        holdReason,
        messageCheckVerdict,
        setCurrentPayment,
        setPaymentStatus,
        setHoldReason,
        setMessageCheckVerdict,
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
