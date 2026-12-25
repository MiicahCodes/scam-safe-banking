"use client";

import {
  Alert,
  Button,
  Container,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { describeHoldFindings } from "../../lib/messageFindingText";
import { usePrototype } from "../../lib/prototypeState";
import { usePaymentActions } from "../../lib/usePaymentActions";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { formatCents } from "../../lib/format";
import { ApiErrorNote } from "../../components/ApiErrorNote";
import { CallUsCard } from "../../components/CallUsCard";

export default function HeldPage() {
  const { holdReason, messageCheckResult } = usePrototype();
  const { release, cancel, error, busyAction } = usePaymentActions();
  const currentPayment = useRequirePayment();

  if (!currentPayment) return null;

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Alert
          icon={<IconAlertTriangle size={20} />}
          title="We've paused your payment"
        >
          Your payment to {currentPayment.payee} for{" "}
          {formatCents(currentPayment.amountCents)} has been paused.
        </Alert>

        <Paper p="lg" withBorder>
          <Stack gap="md">
            <Text size="md">
              This can happen when a payment has features that sometimes appear in
              scams. You can still send it — it&apos;s your money.
            </Text>

            {holdReason === "suspicious-message" &&
              describeHoldFindings(messageCheckResult).map((line) => (
                <Text key={line} size="md" fw={500}>
                  {line}
                </Text>
              ))}
          </Stack>
        </Paper>

        <Stack gap="sm">
          {error && <ApiErrorNote message={error} />}
          <Button
            variant="filled"
            size="lg"
            fullWidth
            loading={busyAction === "release"}
            disabled={busyAction === "cancel"}
            onClick={release}
          >
            Release anyway
          </Button>
          <Button
            variant="outline"
            color="red"
            size="lg"
            fullWidth
            loading={busyAction === "cancel"}
            disabled={busyAction === "release"}
            onClick={cancel}
          >
            Cancel payment
          </Button>
          <CallUsCard title="Call us" />
        </Stack>
      </Stack>
    </Container>
  );
}
