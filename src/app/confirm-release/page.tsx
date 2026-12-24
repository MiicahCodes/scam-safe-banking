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
import { describeConfirmFinding } from "../../lib/messageFindingText";
import { usePaymentActions } from "../../lib/usePaymentActions";
import { usePrototype } from "../../lib/prototypeState";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { CallUsCard } from "../../components/CallUsCard";

export default function ConfirmReleasePage() {
  const { messageCheckResult } = usePrototype();
  const { sendAnyway, cancel } = usePaymentActions();
  const currentPayment = useRequirePayment();

  if (!currentPayment) return null;

  const finding = describeConfirmFinding(messageCheckResult);

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Alert
          color="harbor-amber"
          variant="light"
          icon={<IconAlertTriangle size={20} />}
          title={finding.title}
          styles={{
            title: { color: "var(--mantine-color-dark-9)" },
            message: { color: "var(--mantine-color-dark-9)" },
          }}
        >
          {finding.text}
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
