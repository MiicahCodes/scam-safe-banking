import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createPayment } from "./api";
import { usePrototype } from "./prototypeState";
import { useAccountSummary } from "./useAccountSummary";
import { validatePayment } from "./validatePayment";

/** The Send money form: its fields, its errors, and what happens on Continue. */
export function useSendMoneyForm() {
  const router = useRouter();
  const { startPayment, finishPayment } = usePrototype();
  const { summary, loading, error: summaryError, reload } = useAccountSummary();
  const [payeeId, setPayeeId] = useState<string | null>(null);
  const [newPayeeName, setNewPayeeName] = useState("");
  const [amount, setAmount] = useState<number | string>("");
  const [memo, setMemo] = useState("");
  const [payeeError, setPayeeError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isNewPayee = payeeId === "new";
  const payees = summary?.payees ?? [];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setPayeeError(null);
    setNameError(null);
    setAmountError(null);
    setSubmitError(null);

    const resolvedPayee = isNewPayee
      ? newPayeeName.trim()
      : (payees.find((p) => p.id === payeeId)?.name ?? "");
    // The number input gives dollars; money is stored as integer cents.
    const amountCents = typeof amount === "number" ? Math.round(amount * 100) : NaN;
    const error = validatePayment({
      payee: resolvedPayee,
      amountCents,
      // Without a summary there is no balance to check against; the server checks it anyway.
      balanceCents: summary?.balanceCents ?? Number.MAX_SAFE_INTEGER,
    });
    if (error) {
      // With "Someone new" picked, a missing payee means the name box is empty.
      if (error.field === "payee" && isNewPayee) setNameError("Please enter their name.");
      else if (error.field === "payee") setPayeeError(error.message);
      else setAmountError(error.message);
      return;
    }

    setSubmitting(true);
    // The server decides whether the payee is new, so we only say who she picked.
    const result = await createPayment(
      isNewPayee
        ? { newPayeeName: resolvedPayee, amountCents, memo }
        : { payeeId: payeeId ?? "", amountCents, memo },
    );
    setSubmitting(false);
    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    const { payment, pauseReasons } = result.data;
    startPayment(
      {
        id: payment.id,
        payee: payment.payee,
        amountCents: payment.amountCents,
        memo: payment.memo,
        isNewPayee: payment.isNewPayee,
      },
      pauseReasons,
    );
    if (payment.status === "sent") {
      // A payment that goes straight through is finished, like one released after the questions.
      finishPayment();
      router.push("/sent");
      return;
    }
    router.push("/questions");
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
    nameError,
    amountError,
    isNewPayee,
    payees,
    summaryLoading: loading,
    summaryError,
    reloadSummary: reload,
    submitting,
    submitError,
    submit,
  };
}
