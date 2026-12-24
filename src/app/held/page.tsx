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
import { useRouter } from "next/navigation";
import { usePrototype } from "../../lib/prototypeState";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { formatCents } from "../../lib/format";
import { CallUsCard } from "../../components/CallUsCard";

export default function HeldPage() {
  const router = useRouter();
  const {
    holdReason,
    setPaymentStatus,
    clearPayment,
  } = usePrototype();

  const currentPayment = useRequirePayment();

  if (!currentPayment) return null;

  function handleRelease() {
    if (holdReason === "suspicious-message") {
      router.push("/confirm-release");
    } else {
      setPaymentStatus("sent");
      router.push("/sent");
    }
  }

  function handleCancel() {
    setPaymentStatus("cancelled");
    clearPayment();
    router.push("/cancelled");
  }

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Alert
          color="harbor-amber"
          variant="light"
          icon={<IconAlertTriangle size={20} />}
          title="We've paused your payment"
          styles={{
            title: { color: "var(--mantine-color-dark-9)" },
            message: { color: "var(--mantine-color-dark-9)" },
          }}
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

            {holdReason === "suspicious-message" && (
              <Text size="md" fw={500}>
                You checked a message and we have no record of sending it.
              </Text>
            )}
          </Stack>
        </Paper>

        <Stack gap="sm">
          <Button variant="filled" size="lg" fullWidth onClick={handleRelease}>
            Release anyway
          </Button>
          <Button variant="outline" color="red" size="lg" fullWidth onClick={handleCancel}>
            Cancel payment
          </Button>
          <CallUsCard title="Call us" />
        </Stack>
      </Stack>
    </Container>
  );
}
