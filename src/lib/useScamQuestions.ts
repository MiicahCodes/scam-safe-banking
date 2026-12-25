import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitAnswers } from "./api";
import { CONTACTED_FIRST_QUESTION_ID, QUESTIONS } from "./questions";
import { usePrototype } from "./prototypeState";
import type { Answer, CurrentPayment } from "../types/payment";

/** Everything the Scam questions screen needs: the answers, why we are asking, and Continue. */
export function useScamQuestions(payment: CurrentPayment | null) {
  const router = useRouter();
  const {
    answers,
    setAnswers,
    pauseReasons,
    messageCheckResult,
    setMessageCheckResult,
    holdPayment,
    finishPayment,
  } = usePrototype();
  const [showError, setShowError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function setAnswer(questionId: string, value: Answer) {
    setAnswers({ ...answers, [questionId]: value });
    setShowError(false);
    // A check only matters while she says someone contacted her first. Dropping it when she
    // changes Yes to No stops a stale result from holding a payment she no longer links to a message.
    if (questionId === CONTACTED_FIRST_QUESTION_ID && answers[questionId] === "yes" && value === "no") {
      setMessageCheckResult(null);
    }
  }

  /** Continue stays enabled; an unanswered question shows a message instead of navigating. */
  async function submit() {
    if (!payment || submitting) return;
    if (QUESTIONS.some((question) => !answers[question.id])) {
      setShowError(true);
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    // Stub until task 9.2: it will send messageCheckResult?.id.
    void messageCheckResult;
    const result = await submitAnswers(payment.id, answers, null);
    setSubmitting(false);
    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }
    const updated = result.data.payment;
    if (updated.status === "held") {
      holdPayment(updated.holdReason ?? "questions");
      router.push("/held");
      return;
    }
    finishPayment();
    router.push("/sent");
  }

  return { answers, pauseReasons, showError, submitting, submitError, setAnswer, submit };
}
