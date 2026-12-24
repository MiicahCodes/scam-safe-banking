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
import { BANK_PHONE_NUMBER } from "../../lib/bank";

export default function ConfirmReleasePage() {
  const router = useRouter();
  const { currentPayment, setPaymentStatus, clearPayment } = usePrototype();

  // Guard — redirect to /send if no active payment.
  useEffect(() => {
    if (!currentPayment) {
      router.replace("/send");
    }
  }, [currentPayment, router]);

  if (!currentPayment) return null;

  function handleSendAnyway() {
    setPaymentStatus("sent");
    router.push("/sent");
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
          title="We have no record of that message"
          styles={{
            title: { color: "var(--mantine-color-dark-9)" },
            message: { color: "var(--mantine-color-dark-9)" },
          }}
        >
          The message you checked does not match anything we sent you. If someone
          is asking you to make this payment, it may be a scam.
        </Alert>

        <Paper p="lg" withBorder>
          <Text size="md">
            You can still send the payment — it&apos;s your decision. If you&apos;re not
            sure, please call us first.
          </Text>
        </Paper>

        <Stack gap="sm">
          <Button variant="filled" size="lg" fullWidth onClick={handleSendAnyway}>
            Send the payment anyway
          </Button>
          <Button variant="outline" color="red" size="lg" fullWidth onClick={handleCancel}>
            Cancel payment
          </Button>
          <Paper p="md" withBorder>
            <Stack gap="xs">
              <Title order={3} size="md">Call us first</Title>
              <Text size="lg" fw={700}>{BANK_PHONE_NUMBER}</Text>
              <Text size="md" c="dimmed">
                Or use the number on the back of your card.
              </Text>
            </Stack>
          </Paper>
        </Stack>
      </Stack>
    </Container>
  );
}
