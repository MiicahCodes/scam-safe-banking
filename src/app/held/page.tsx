"use client";

import {
  Alert,
  Button,
  Container,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePrototype } from "../../lib/prototypeState";

const BANK_PHONE = "1-800-555-0199";

function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export default function HeldPage() {
  const router = useRouter();
  const {
    currentPayment,
    holdReason,
    setPaymentStatus,
    clearPayment,
  } = usePrototype();

  // Guard — redirect to /send if no active payment.
  useEffect(() => {
    if (!currentPayment) {
      router.replace("/send");
    }
  }, [currentPayment, router]);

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
          <Paper p="md" withBorder>
            <Stack gap="xs">
              <Title order={3} size="md">Call us</Title>
              <Text size="lg" fw={700}>{BANK_PHONE}</Text>
              <Text size="sm" c="dimmed">
                Or use the number on the back of your card.
              </Text>
            </Stack>
          </Paper>
        </Stack>
      </Stack>
    </Container>
  );
}
