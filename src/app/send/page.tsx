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
import { KNOWN_PAYEES } from "../../lib/prototypeData";
import { useSendMoneyForm } from "../../lib/useSendMoneyForm";

const PAYEE_OPTIONS = [
  ...KNOWN_PAYEES.map((p) => ({ value: p.id, label: p.name })),
  { value: "new", label: "Someone new" },
];

export default function SendPage() {
  const form = useSendMoneyForm();

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} href="/" size="md">← Back to account</Anchor>
        <Title order={2}>Send money</Title>

        <Paper p="lg" withBorder>
          <form onSubmit={form.submit} noValidate>
            <Stack gap="md">
              <Select
                label="Who are you paying?"
                placeholder="Choose a payee"
                data={PAYEE_OPTIONS}
                value={form.payeeId}
                onChange={form.setPayeeId}
                error={form.payeeError}
                size="md"
              />

              {form.isNewPayee && (
                <TextInput
                  label="Their name"
                  placeholder="Enter their name"
                  value={form.newPayeeName}
                  onChange={(e) => form.setNewPayeeName(e.currentTarget.value)}
                  size="md"
                />
              )}

              <NumberInput
                label="Amount"
                placeholder="0.00"
                prefix="$"
                decimalScale={2}
                min={0.01}
                value={form.amount}
                onChange={form.setAmount}
                error={form.amountError}
                size="md"
              />

              <TextInput
                label="What's this payment for?"
                placeholder="Optional memo"
                value={form.memo}
                onChange={(e) => form.setMemo(e.currentTarget.value)}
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
