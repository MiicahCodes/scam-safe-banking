import { useState } from "react";
import { useRouter } from "next/navigation";
import { getPayment } from "./api";
import { usePrototype } from "./prototypeState";

const NOT_HELD_MESSAGE = "This payment has already been dealt with.";

/** What the "Review payment" button on a held Dashboard row does. */
export function useReviewHeldPayment() {
  const router = useRouter();
  const { startPayment, holdPayment, setMessageCheckResult } = usePrototype();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function review(id: string) {
    if (busyId) return;
    setError(null);
    setBusyId(id);
    const result = await getPayment(id);
    setBusyId(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    const { payment } = result.data;
    // The row may be stale: the payment could have been released or cancelled since.
    if (payment.status !== "held" || payment.holdReason === null) {
      setError(NOT_HELD_MESSAGE);
      return;
    }
    startPayment(
      {
        id: payment.id,
        payee: payment.payee,
        amountCents: payment.amountCents,
        memo: payment.memo,
        isNewPayee: payment.isNewPayee,
      },
      [],
    );
    holdPayment(payment.holdReason);
    setMessageCheckResult(payment.messageCheck);
    router.push("/held");
  }

  return { review, busyId, error };
}
