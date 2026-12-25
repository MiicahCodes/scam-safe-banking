import { useState, type FormEvent } from "react";
import { fakeMessageCheck } from "./fakeDecisions";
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

  function submit(event?: FormEvent) {
    event?.preventDefault();
    setBodyError(null);

    if (!body.trim()) {
      setBodyError("Please paste the message you want to check.");
      return;
    }

    setMessageCheckResult(fakeMessageCheck(code, body));
  }

  return {
    code,
    setCode,
    body,
    setBody,
    bodyError,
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
