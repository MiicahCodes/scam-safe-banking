import { useState, type FormEvent } from "react";
import { checkMessage } from "./api";
import { isSuspiciousResult } from "./isSuspiciousResult";
import type { SampleMessage } from "./sampleMessages";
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

  async function runCheck(checkCode: string, checkBody: string) {
    setBodyError(null);
    setCheckError(null);
    if (!checkBody.trim()) {
      setBodyError("Please paste the message you want to check.");
      return;
    }
    setChecking(true);
    const response = await checkMessage(checkCode, checkBody);
    setChecking(false);
    // On failure the fields stay as typed and any earlier result is left alone.
    if (response.ok) setMessageCheckResult(response.data.check);
    else setCheckError(response.message);
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    return runCheck(code, body);
  }

  /** Runs the check again with the code and message already in the form. */
  function retry() {
    return runCheck(code, body);
  }

  /** Fills both fields and checks with those values, because state has not updated yet. */
  function runSample(sample: SampleMessage) {
    setCode(sample.code);
    setBody(sample.text);
    return runCheck(sample.code, sample.text);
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
    couldNotCheck:
      messageCheckResult !== null &&
      (messageCheckResult.linkVerdict === "could-not-check" || messageCheckResult.phoneVerdict === "could-not-check"),
    hasHeldPayment: paymentStatus === "held",
    submit,
    retry,
    runSample,
    cancel,
    cancelError,
    cancelling,
  };
}
