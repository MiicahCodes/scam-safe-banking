import { useState, type FormEvent } from "react";
import { checkMessage } from "./api";
import { isSuspiciousResult } from "./isSuspiciousResult";
import { usePaymentActions } from "./usePaymentActions";
import { usePrototype } from "./prototypeState";

/** The Check a message form: its boxes, its error, its result, and what the buttons do. */
export function useMessageChecker() {
  const { paymentStatus, messageCheckResult, setMessageCheckResult } = usePrototype();
  const { cancel, error: cancelError, busy: cancelling } = usePaymentActions();
  const [code, setCode] = useState("");
  const [body, setBody] = useState("");
  const [bodyError, setBodyError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    setBodyError(null);
    setCheckError(null);
    if (!body.trim()) {
      setBodyError("Please paste the message you want to check.");
      return;
    }
    setChecking(true);
    const response = await checkMessage(code, body);
    setChecking(false);
    // On failure the fields stay as typed and any earlier result is left alone.
    if (response.ok) setMessageCheckResult(response.data.check);
    else setCheckError(response.message);
  }

  return {
    code,
    setCode,
    body,
    setBody,
    bodyError,
    checking,
    checkError,
    /** The result lives in shared state, so the questions screen can use it too. */
    result: messageCheckResult,
    isSuspicious: messageCheckResult !== null && isSuspiciousResult(messageCheckResult),
    hasHeldPayment: paymentStatus === "held",
    submit,
    cancel,
    cancelError,
    cancelling,
  };
}
