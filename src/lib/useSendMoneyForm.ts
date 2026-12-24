import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { fakePauseRule } from "./fakeDecisions";
import { AVAILABLE_BALANCE_CENTS, KNOWN_PAYEES } from "./prototypeData";
import { usePrototype } from "./prototypeState";
import { validatePayment } from "./validatePayment";

/** The Send money form: its fields, its errors, and what happens on Continue. */
export function useSendMoneyForm() {
  const router = useRouter();
  const { startPayment, setPaymentStatus } = usePrototype();

  const [payeeId, setPayeeId] = useState<string | null>(null);
  const [newPayeeName, setNewPayeeName] = useState("");
  const [amount, setAmount] = useState<number | string>("");
  const [memo, setMemo] = useState("");
  const [payeeError, setPayeeError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);

  const isNewPayee = payeeId === "new";

  function submit(e: FormEvent) {
    e.preventDefault();
    setPayeeError(null);
    setAmountError(null);

    const resolvedPayee = isNewPayee
      ? newPayeeName.trim()
      : (KNOWN_PAYEES.find((p) => p.id === payeeId)?.name ?? "");

    // The number input gives dollars; money is stored as integer cents.
    const amountCents = typeof amount === "number" ? Math.round(amount * 100) : NaN;

    const error = validatePayment({
      payee: resolvedPayee,
      amountCents,
      balanceCents: AVAILABLE_BALANCE_CENTS,
    });

    if (error) {
      if (error.field === "payee") setPayeeError(error.message);
      else setAmountError(error.message);
      return;
    }

    const payment = { payee: resolvedPayee, amountCents, memo, isNewPayee };
    startPayment(payment);

    const { decision } = fakePauseRule(payment);
    if (decision === "pause") {
      router.push("/questions");
      return;
    }
    // A payment that goes straight through is finished, like one released after the questions.
    setPaymentStatus("sent");
    router.push("/sent");
  }

  return {
    payeeId,
    setPayeeId,
    newPayeeName,
    setNewPayeeName,
    amount,
    setAmount,
    memo,
    setMemo,
    payeeError,
    amountError,
    isNewPayee,
    submit,
  };
}
