"use client";

import {
  Anchor,
  Button,
  Container,
  NumberInput,
  Paper,
  Select,
  Stack,
  TextInput,
  Title,
} from "@mantine/core";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AVAILABLE_BALANCE_CENTS, KNOWN_PAYEES } from "../../lib/prototypeData";
import { fakePauseRule } from "../../lib/fakeDecisions";
import { validatePayment } from "../../lib/validatePayment";
import { usePrototype } from "../../lib/prototypeState";

const PAYEE_OPTIONS = [
  ...KNOWN_PAYEES.map((p) => ({ value: p.id, label: p.name })),
  { value: "new", label: "Someone new" },
];

export default function SendPage() {
  const router = useRouter();
  const { setCurrentPayment } = usePrototype();

  const [payeeId, setPayeeId] = useState<string | null>(null);
  const [newPayeeName, setNewPayeeName] = useState("");
  const [amount, setAmount] = useState<number | string>("");
  const [memo, setMemo] = useState("");
  const [payeeError, setPayeeError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);

  const isNewPayee = payeeId === "new";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPayeeError(null);
    setAmountError(null);

    const resolvedPayee =
      isNewPayee ? newPayeeName.trim() : KNOWN_PAYEES.find((p) => p.id === payeeId)?.name ?? "";

    // Convert the NumberInput value to cents (it gives dollars as a number).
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

    const payment = {
      payee: resolvedPayee,
      amountCents,
      memo,
      isNewPayee,
    };
    setCurrentPayment(payment);

    const decision = fakePauseRule({
      payeeId: payeeId ?? "",
      amountCents,
      memo,
      isNewPayee,
    });

    router.push(decision === "pause" ? "/questions" : "/sent");
  }

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} href="/" size="md">← Back to account</Anchor>
        <Title order={2}>Send money</Title>

        <Paper p="lg" withBorder>
          <form onSubmit={handleSubmit} noValidate>
            <Stack gap="md">
              <Select
                label="Who are you paying?"
                placeholder="Choose a payee"
                data={PAYEE_OPTIONS}
                value={payeeId}
                onChange={setPayeeId}
                error={payeeError}
                size="md"
              />

              {isNewPayee && (
                <TextInput
                  label="Their name"
                  placeholder="Enter their name"
                  value={newPayeeName}
                  onChange={(e) => setNewPayeeName(e.currentTarget.value)}
                  size="md"
                />
              )}

              <NumberInput
                label="Amount"
                placeholder="0.00"
                prefix="$"
                decimalScale={2}
                min={0.01}
                value={amount}
                onChange={setAmount}
                error={amountError}
                size="md"
              />

              <TextInput
                label="What's this payment for?"
                placeholder="Optional memo"
                value={memo}
                onChange={(e) => setMemo(e.currentTarget.value)}
                size="md"
              />

              <Button type="submit" variant="filled" size="lg" fullWidth mt="sm">
                Continue
              </Button>
            </Stack>
          </form>
        </Paper>
      </Stack>
    </Container>
  );
}
