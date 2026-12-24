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
import { usePaymentActions } from "../../lib/usePaymentActions";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { CallUsCard } from "../../components/CallUsCard";

export default function ConfirmReleasePage() {
  const { sendAnyway, cancel } = usePaymentActions();
  const currentPayment = useRequirePayment();

  if (!currentPayment) return null;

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
          <Button variant="filled" size="lg" fullWidth onClick={sendAnyway}>
            Send the payment anyway
          </Button>
          <Button variant="outline" color="red" size="lg" fullWidth onClick={cancel}>
            Cancel payment
          </Button>
          <CallUsCard title="Call us first" />
        </Stack>
      </Stack>
    </Container>
  );
}
