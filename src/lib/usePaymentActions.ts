import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelPayment, releasePayment } from "./api";
import { usePrototype } from "./prototypeState";

export type PaymentAction = "release" | "cancel";

/** What the buttons on the held and confirm-release screens do. */
export function usePaymentActions() {
  const router = useRouter();
  const { currentPayment, holdReason, finishPayment, clearPayment } = usePrototype();
  const [busyAction, setBusyAction] = useState<PaymentAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** "Release anyway": a suspicious message gets one more confirmation first. */
  async function release() {
    if (holdReason === "suspicious-message") {
      router.push("/confirm-release");
      return;
    }
    await sendAnyway();
  }

  async function sendAnyway() {
    if (!currentPayment || busyAction) return;
    setError(null);
    setBusyAction("release");
    const result = await releasePayment(currentPayment.id);
    setBusyAction(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    finishPayment();
    router.push("/sent");
  }

  /** Clearing the payment also resets the status, so nothing is left to resume. */
  async function cancel() {
    if (!currentPayment || busyAction) return;
    setError(null);
    setBusyAction("cancel");
    const result = await cancelPayment(currentPayment.id);
    setBusyAction(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    clearPayment();
    router.push("/cancelled");
  }

  // Stubs for PD-T8.1: not wired to the dialog until PD-T8.2.
  const confirmOpen = false;
  const openConfirm = () => {};
  const closeConfirm = () => {};

  return {
    release,
    sendAnyway,
    cancel,
    error,
    busy: busyAction !== null,
    busyAction,
    confirmOpen,
    openConfirm,
    closeConfirm,
  };
}
