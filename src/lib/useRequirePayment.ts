import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrototype } from "./prototypeState";
import type { CurrentPayment } from "../types/payment";

/**
 * For screens that only make sense mid-payment (questions, held, confirm-release).
 * Sends the user back to /send when the screen opens with no payment in progress, and returns
 * the payment otherwise. A payment that was already sent is finished, so it is not in progress.
 * Callers should render nothing while it is null.
 *
 * It checks once, when the screen opens. If the payment is cleared while the customer is leaving
 * (Cancel payment), a second redirect to /send would undo the move to /cancelled.
 */
export function useRequirePayment(): CurrentPayment | null {
  const router = useRouter();
  const { currentPayment, paymentStatus } = usePrototype();
  const [openedWithPayment] = useState(currentPayment !== null && paymentStatus !== "sent");

  useEffect(() => {
    if (!openedWithPayment) {
      router.replace("/send");
    }
  }, [openedWithPayment, router]);

  return openedWithPayment ? currentPayment : null;
}
