import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelPayment, releasePayment } from "./api";
import { usePrototype } from "./prototypeState";

export type PaymentAction = "release" | "cancel";

/** What the buttons on the held screen and its confirm dialog do. */
export function usePaymentActions() {
  const router = useRouter();
  const { currentPayment, holdReason, finishPayment, clearPayment } = usePrototype();
  const [busyAction, setBusyAction] = useState<PaymentAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const openConfirm = () => setConfirmOpen(true);
  const closeConfirm = () => setConfirmOpen(false);

  /** "Release anyway": a suspicious message gets one more confirmation first. */
  async function release() {
    if (holdReason === "suspicious-message") {
      openConfirm();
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
