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
import { ApiErrorNote } from "../../components/ApiErrorNote";
import { CallUsCard } from "../../components/CallUsCard";

export default function ConfirmReleasePage() {
  const { messageCheckResult } = usePrototype();
  const { sendAnyway, cancel, error, busyAction } = usePaymentActions();
  const currentPayment = useRequirePayment();

  if (!currentPayment) return null;

  const finding = describeConfirmFinding(messageCheckResult);

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Alert
          icon={<IconAlertTriangle size={20} />}
          title={finding.title}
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
          {error && <ApiErrorNote message={error} />}
          <Button
            variant="filled"
            size="lg"
            fullWidth
            loading={busyAction === "release"}
            disabled={busyAction === "cancel"}
            onClick={sendAnyway}
          >
            Send the payment anyway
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
          <CallUsCard title="Call us first" />
        </Stack>
      </Stack>
    </Container>
  );
}
