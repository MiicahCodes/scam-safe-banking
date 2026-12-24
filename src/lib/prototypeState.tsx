"use client";

// Shared prototype state across all screens.
// Uses React context — no localStorage, no URL params, no server.
//
// Wrap the app with <PrototypeProvider> in layout.tsx (or the nearest
// client boundary) so every page can read and update the payment state.

import { createContext, useContext, useState, ReactNode } from "react";
import type { Answer, CurrentPayment, HoldReason, PaymentStatus } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

const NO_ANSWERS: Answer[] = [null, null, null, null];

interface PrototypeState {
  currentPayment: CurrentPayment | null;
  paymentStatus: PaymentStatus;
  holdReason: HoldReason;
  /** The four scam question answers. Kept here so they survive a message check. */
  answers: Answer[];
  messageCheckResult: MessageCheckResult | null;
  setCurrentPayment: (payment: CurrentPayment) => void;
  setPaymentStatus: (status: PaymentStatus) => void;
  setHoldReason: (reason: HoldReason) => void;
  setAnswers: (answers: Answer[]) => void;
  setMessageCheckResult: (result: MessageCheckResult | null) => void;
  /** Starts a new payment with a clean slate, so old answers and checks never carry over. */
  startPayment: (payment: CurrentPayment) => void;
  /** Resets all payment-related state back to initial values. */
  clearPayment: () => void;
}

const PrototypeContext = createContext<PrototypeState | null>(null);

export function PrototypeProvider({
  children,
  initialPayment = null,
  initialHoldReason = null,
  initialMessageCheckResult = null,
  initialPaymentStatus = "none",
}: {
  children: ReactNode;
  /** Lets a test start with a payment in progress, as if the Send money form had run. */
  initialPayment?: CurrentPayment | null;
  /** Lets a test start on a held payment, as if the scam questions had held it. */
  initialHoldReason?: HoldReason;
  /** Lets a test start with a message already checked, as if the check had run. */
  initialMessageCheckResult?: MessageCheckResult | null;
  /** Lets a test start with a payment already held. */
  initialPaymentStatus?: PaymentStatus;
}) {
  const [currentPayment, setCurrentPayment] = useState<CurrentPayment | null>(initialPayment);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(initialPaymentStatus);
  const [holdReason, setHoldReason] = useState<HoldReason>(initialHoldReason);
  const [answers, setAnswers] = useState<Answer[]>(NO_ANSWERS);
  const [messageCheckResult, setMessageCheckResult] = useState<MessageCheckResult | null>(
    initialMessageCheckResult,
  );

  function clearPayment() {
    setCurrentPayment(null);
    setPaymentStatus("none");
    setHoldReason(null);
    setAnswers(NO_ANSWERS);
    setMessageCheckResult(null);
  }

  function startPayment(payment: CurrentPayment) {
    setCurrentPayment(payment);
    setPaymentStatus("none");
    setHoldReason(null);
    setAnswers(NO_ANSWERS);
    setMessageCheckResult(null);
  }

  return (
    <PrototypeContext.Provider
      value={{
        currentPayment,
        paymentStatus,
        holdReason,
        answers,
        messageCheckResult,
        setCurrentPayment,
        setPaymentStatus,
        setHoldReason,
        setAnswers,
        setMessageCheckResult,
        startPayment,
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
