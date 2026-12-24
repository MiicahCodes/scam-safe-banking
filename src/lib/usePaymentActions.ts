import { useRouter } from "next/navigation";
import { usePrototype } from "./prototypeState";

/** What the buttons on the held and confirm-release screens do. */
export function usePaymentActions() {
  const router = useRouter();
  const { holdReason, setPaymentStatus, clearPayment } = usePrototype();

  /** "Release anyway": a suspicious message gets one more confirmation first. */
  function release() {
    if (holdReason === "suspicious-message") {
      router.push("/confirm-release");
      return;
    }
    sendAnyway();
  }

  function sendAnyway() {
    setPaymentStatus("sent");
    router.push("/sent");
  }

  /** Clearing the payment also resets the status, so nothing is left to resume. */
  function cancel() {
    clearPayment();
    router.push("/cancelled");
  }

  return { release, sendAnyway, cancel };
}
