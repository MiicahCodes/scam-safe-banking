"use client";

import {
  Anchor,
  Button,
  Container,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconArrowLeft, IconShieldCheck } from "@tabler/icons-react";
import Link from "next/link";
import { useSendMoneyForm } from "../lib/useSendMoneyForm";
import { ApiErrorNote } from "./ApiErrorNote";

// Bold labels match the mockup and keep each field easy to tell apart.
const BOLD_LABEL = { label: { fontWeight: 700 } };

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
        <Anchor component={Link} href="/" size="md">
          <Group gap={6} wrap="nowrap" component="span" display="inline-flex">
            <IconArrowLeft size={20} aria-hidden />
            Back to account
          </Group>
        </Anchor>
        <Stack gap="xs">
          <Title order={2}>Send money</Title>
          <Group gap="xs" wrap="nowrap" align="center">
            <IconShieldCheck size={24} color="var(--mantine-color-harbor-teal-6)" aria-hidden />
            <Text size="md" c="dimmed">
              We&apos;ll check anything unusual before it goes.
            </Text>
          </Group>
        </Stack>

        <Paper p="lg" radius="lg" withBorder>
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
                styles={BOLD_LABEL}
              />

              {form.isNewPayee && (
                <TextInput
                  label="Their name"
                  placeholder="Enter their name"
                  value={form.newPayeeName}
                  onChange={(e) => form.setNewPayeeName(e.currentTarget.value)}
                  error={form.nameError}
                  size="md"
                  styles={BOLD_LABEL}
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
                styles={BOLD_LABEL}
              />

              <TextInput
                label="What's this payment for?"
                placeholder="Optional memo"
                value={form.memo}
                onChange={(e) => form.setMemo(e.currentTarget.value)}
                size="md"
                styles={BOLD_LABEL}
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
