"use client";

import { Anchor, Box, Button, Container, Paper, Stack, Text } from "@mantine/core";
import { IconHandStop } from "@tabler/icons-react";
import { describeConfirmFinding, describeHoldFindings } from "../../lib/messageFindingText";
import { usePrototype } from "../../lib/prototypeState";
import { usePaymentActions } from "../../lib/usePaymentActions";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { BANK_PHONE_NUMBER } from "../../lib/bank";
import { formatCents } from "../../lib/format";
import { HELD_BORDER, TONES } from "../../lib/colors";
import { ApiErrorNote } from "../../components/ApiErrorNote";
import { ConfirmReleaseDialog } from "../../components/ConfirmReleaseDialog";
import { DetailRows } from "../../components/DetailRows";
import { PhoneButton } from "../../components/PhoneButton";
import { ScreenHero } from "../../components/ScreenHero";

export default function HeldPage() {
  const { holdReason, messageCheckResult } = usePrototype();
  const { release, sendAnyway, cancel, error, busyAction, confirmOpen, closeConfirm } =
    usePaymentActions();
  const currentPayment = useRequirePayment();

  if (!currentPayment) return null;

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <ScreenHero
          tone="held"
          icon={<IconHandStop size={36} />}
          title="We're holding this payment"
          subtitle="Your money hasn't left your account."
        />

        <Paper p="lg" bg="white" withBorder>
          <Stack gap="md">
            <DetailRows
              rows={[
                { label: "To", value: currentPayment.payee },
                { label: "Amount", value: formatCents(currentPayment.amountCents) },
              ]}
            />
            <Box
              p="md"
              style={{
                backgroundColor: TONES.held.backgroundColor,
                color: TONES.held.color,
                border: `1px solid ${HELD_BORDER}`,
                borderRadius: 8,
              }}
            >
              <Stack gap="sm">
                <Text size="md" c="inherit">
                  This can happen when a payment has features that sometimes appear in
                  scams. You can still send it — it&apos;s your money.
                </Text>
                {holdReason === "suspicious-message" &&
                  describeHoldFindings(messageCheckResult).map((line) => (
                    <Text key={line} size="md" fw={500} c="inherit">
                      {line}
                    </Text>
                  ))}
              </Stack>
            </Box>
          </Stack>
        </Paper>

        <Stack gap="sm" align="stretch">
          {error && !confirmOpen && <ApiErrorNote message={error} />}
          <PhoneButton variant="filled" label="Call us first" sublabel={BANK_PHONE_NUMBER} />
          <Text size="md" ta="center">
            Or use the number on the back of your card.
          </Text>
          <Button
            variant="outline"
            size="lg"
            fullWidth
            loading={busyAction === "cancel"}
            disabled={busyAction === "release"}
            onClick={cancel}
          >
            Cancel payment
          </Button>
          <Anchor
            component="button"
            type="button"
            underline="always"
            size="md"
            mih={44}
            disabled={busyAction !== null}
            onClick={release}
          >
            Release anyway
          </Anchor>
        </Stack>
      </Stack>

      <ConfirmReleaseDialog
        opened={confirmOpen}
        amountCents={currentPayment.amountCents}
        finding={describeConfirmFinding(messageCheckResult).text}
        busy={busyAction === "release"}
        error={error}
        onClose={closeConfirm}
        onConfirm={sendAnyway}
      />
    </Container>
  );
}
