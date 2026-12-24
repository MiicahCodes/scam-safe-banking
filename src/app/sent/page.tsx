"use client";

import { IconCheck } from "@tabler/icons-react";
import { usePrototype } from "../../lib/prototypeState";
import { formatCents } from "../../lib/format";
import { ResultScreen } from "../../components/ResultScreen";

export default function SentPage() {
  const { currentPayment } = usePrototype();

  const message = currentPayment
    ? `Your payment of ${formatCents(currentPayment.amountCents)} to ${currentPayment.payee} has been sent.`
    : "Your payment has been sent.";

  return (
    <ResultScreen
      icon={<IconCheck size={40} />}
      iconColor="harbor-navy"
      iconVariant="filled"
      title="Payment sent"
      message={message}
    />
  );
}
