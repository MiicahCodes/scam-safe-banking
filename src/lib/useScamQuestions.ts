import { useState } from "react";
import { useRouter } from "next/navigation";
import { fakeHoldDecision, fakePauseRule } from "./fakeDecisions";
import { usePrototype } from "./prototypeState";
import type { Answer, CurrentPayment } from "../types/payment";

/** Everything the Scam questions screen needs: the answers, why we are asking, and Continue. */
export function useScamQuestions(payment: CurrentPayment | null) {
  const router = useRouter();
  const { answers, setAnswers, messageCheckResult, setPaymentStatus, setHoldReason } =
    usePrototype();
  const [showError, setShowError] = useState(false);

  const pauseReasons = payment ? fakePauseRule(payment).reasons : [];

  function setAnswer(index: number, value: Answer) {
    setAnswers(answers.map((existing, i) => (i === index ? value : existing)));
    setShowError(false);
  }

  /** Continue stays enabled; an unanswered question shows a message instead of navigating. */
  function submit() {
    if (answers.some((answer) => answer === null)) {
      setShowError(true);
      return;
    }

    const hold = fakeHoldDecision(answers, messageCheckResult);
    if (hold.outcome === "hold") {
      setPaymentStatus("held");
      setHoldReason(hold.reason);
      router.push("/held");
    } else {
      setPaymentStatus("sent");
      router.push("/sent");
    }
  }

  return { answers, pauseReasons, showError, setAnswer, submit };
}
