"use client";

import {
  Anchor,
  Button,
  Container,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import Link from "next/link";
import { useSendMoneyForm } from "../lib/useSendMoneyForm";
import { ApiErrorNote } from "./ApiErrorNote";

/** The Send money screen's content. Its field state lives here so a changed `key` clears it. */
export function SendMoneyForm() {
  const form = useSendMoneyForm();
  const payeeOptions = [
    ...form.payees.map((p) => ({ value: p.id, label: p.name })),
    { value: "new", label: "Someone new" },
  ];

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} href="/" size="md">← Back to account</Anchor>
        <Title order={2}>Send money</Title>

        <Paper p="lg" withBorder>
          <form onSubmit={form.submit} noValidate>
            <Stack gap="md">
              {form.summaryLoading && <Text size="md">Loading your account…</Text>}
              {form.summaryError && (
                <Stack gap="xs" align="flex-start">
                  <ApiErrorNote message={form.summaryError} />
                  <Button variant="outline" size="lg" onClick={form.reloadSummary}>
                    Try again
                  </Button>
                </Stack>
              )}
              <Select
                label="Who are you paying?"
                placeholder="Choose a payee"
                data={payeeOptions}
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

              {form.submitError && <ApiErrorNote message={form.submitError} />}
              <Button
                type="submit"
                variant="filled"
                size="lg"
                fullWidth
                mt="sm"
                loading={form.submitting}
              >
                Continue
              </Button>
            </Stack>
          </form>
        </Paper>
      </Stack>
    </Container>
  );
}
