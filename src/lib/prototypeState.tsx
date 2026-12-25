"use client";

// Shared prototype state across all screens.
// Uses React context — no localStorage, no URL params, no server.
//
// The state is changed only through actions, never through raw setters, so values that belong
// together (status and hold reason, a payment and its answers) cannot drift apart.
//
// Wrap the app with <PrototypeProvider> in layout.tsx (or the nearest
// client boundary) so every page can read and update the payment state.

import { createContext, useContext, useState, ReactNode } from "react";
import type {
  Answers,
  CurrentPayment,
  HoldKind,
  HoldReason,
  PauseReason,
  PaymentStatus,
} from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

interface PrototypeState {
  currentPayment: CurrentPayment | null;
  /** Why the payment was paused, as the server reported it. */
  pauseReasons: PauseReason[];
  /** "none" while the payment is being set up, "held" while it waits, "sent" once it is finished. */
  paymentStatus: PaymentStatus;
  /** Why the payment is held. Always set while the status is "held", and null otherwise. */
  holdReason: HoldReason;
  /** The scam question answers, by question id. Kept here so they survive a message check. */
  answers: Answers;
  messageCheckResult: MessageCheckResult | null;
  /** Changes when a payment flow ends, so the Send form can remount empty. Bumped by finishPayment and clearPayment. */
  flowVersion: number;
  setAnswers: (answers: Answers) => void;
  setMessageCheckResult: (result: MessageCheckResult | null) => void;
  /** Starts a new payment with a clean slate, so old answers and checks never carry over. */
  startPayment: (payment: CurrentPayment, pauseReasons?: PauseReason[]) => void;
  /** Holds the payment and records why, in one step. */
  holdPayment: (reason: HoldKind) => void;
  /** Marks the payment as sent. A finished payment has no hold reason. */
  finishPayment: () => void;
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
  initialPauseReasons = [],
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
  /** Lets a test start with the pause reasons the server gave. */
  initialPauseReasons?: PauseReason[];
}) {
  const [currentPayment, setCurrentPayment] = useState<CurrentPayment | null>(initialPayment);
  const [pauseReasons, setPauseReasons] = useState<PauseReason[]>(initialPauseReasons);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(initialPaymentStatus);
  const [holdReason, setHoldReason] = useState<HoldReason>(initialHoldReason);
  const [flowVersion, setFlowVersion] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [messageCheckResult, setMessageCheckResult] = useState<MessageCheckResult | null>(
    initialMessageCheckResult,
  );

  /** Everything that belongs to one payment, other than the payment itself. */
  function resetPaymentFlow() {
    setPaymentStatus("none");
    setHoldReason(null);
    setAnswers({});
    setMessageCheckResult(null);
  }

  function clearPayment() {
    setFlowVersion((v) => v + 1);
    setCurrentPayment(null);
    setPauseReasons([]);
    resetPaymentFlow();
  }

  function startPayment(payment: CurrentPayment, reasons: PauseReason[] = []) {
    setCurrentPayment(payment);
    setPauseReasons(reasons);
    resetPaymentFlow();
  }

  function holdPayment(reason: HoldKind) {
    setPaymentStatus("held");
    setHoldReason(reason);
  }

  function finishPayment() {
    setFlowVersion((v) => v + 1);
    setPaymentStatus("sent");
    setHoldReason(null);
  }

  return (
    <PrototypeContext.Provider
      value={{
        currentPayment,
        pauseReasons,
        paymentStatus,
        holdReason,
        answers,
        messageCheckResult,
        flowVersion,
        setAnswers,
        setMessageCheckResult,
        startPayment,
        holdPayment,
        finishPayment,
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
