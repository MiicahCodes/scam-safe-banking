import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePrototype } from "./prototypeState";
import type { CurrentPayment } from "../types/payment";

/**
 * For screens that only make sense mid-payment (questions, held, confirm-release).
 * Sends the user back to /send when no payment is in progress, and returns the payment
 * otherwise. Callers should render nothing while it is null.
 */
export function useRequirePayment(): CurrentPayment | null {
  const router = useRouter();
  const { currentPayment } = usePrototype();

  useEffect(() => {
    if (!currentPayment) {
      router.replace("/send");
    }
  }, [currentPayment, router]);

  return currentPayment;
}
