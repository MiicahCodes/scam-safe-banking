"use client";

import { SendMoneyForm } from "../../components/SendMoneyForm";
import { usePrototype } from "../../lib/prototypeState";

export default function SendPage() {
  const { flowVersion } = usePrototype();
  // A new key remounts the form, so a finished or cleared payment leaves no old input behind.
  return <SendMoneyForm key={flowVersion} />;
}
