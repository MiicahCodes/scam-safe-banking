import type { FormEvent } from "react";
import type { MessageCheckResult } from "../types/messageCheck";

const noop = () => {};

/**
 * The Check a message form: its boxes, its error, its result, and what the buttons do.
 * STUB for the failing-test commit: nothing here does anything yet.
 */
export function useMessageChecker() {
  return {
    code: "",
    setCode: noop as (value: string) => void,
    body: "",
    setBody: noop as (value: string) => void,
    bodyError: null as string | null,
    result: null as MessageCheckResult | null,
    isSuspicious: false,
    hasHeldPayment: false,
    submit: noop as (event?: FormEvent) => void,
    cancel: noop as () => void,
  };
}
