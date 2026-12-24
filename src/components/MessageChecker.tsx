"use client";

// The reference code and message form, plus its result. Used on /check and,
// inline, on the Scam questions screen so the user never leaves the payment.

import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Paper,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { BADGE_COLORS } from "../lib/colors";
import { CallUsCard } from "./CallUsCard";
import { fakeMessageCheck, isSuspiciousResult } from "../lib/fakeDecisions";
import { usePrototype } from "../lib/prototypeState";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";

export function MessageChecker() {
  const { paymentStatus, setPaymentStatus, messageCheckResult, setMessageCheckResult, clearPayment } =
    usePrototype();

  const [code, setCode] = useState("");
  const [body, setBody] = useState("");
  const [bodyError, setBodyError] = useState<string | null>(null);

  const hasHeldPayment = paymentStatus === "held";
  const result = messageCheckResult;
  const isSuspicious = result !== null && isSuspiciousResult(result);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBodyError(null);

    if (!body.trim()) {
      setBodyError("Please paste the message you want to check.");
      return;
    }

    setMessageCheckResult(fakeMessageCheck(code, body));
  }

  function handleCancelPayment() {
    setPaymentStatus("cancelled");
    clearPayment();
  }

  return (
    <Stack gap="lg">
      <Paper p="lg" withBorder>
        <form onSubmit={handleSubmit} noValidate>
          <Stack gap="md">
            <TextInput
              label="Reference code"
              placeholder="HBL-2026-0892"
              description="A code like HBL-YYYY-NNNN — shown at the top of real messages"
              value={code}
              onChange={(e) => setCode(e.currentTarget.value)}
              size="md"
            />

            <Textarea
              label="Paste the message here"
              placeholder="Paste the full message text…"
              minRows={5}
              value={body}
              onChange={(e) => setBody(e.currentTarget.value)}
              error={bodyError}
              size="md"
            />

            <Button type="submit" variant="filled" size="lg" fullWidth>
              Check this message
            </Button>
          </Stack>
        </form>
      </Paper>

      {result && (
        <Paper p="lg" withBorder>
          <Stack gap="md">
            <Title order={3}>What we found</Title>

            {result.codeVerdict === "sent" && (
              <Stack gap="xs">
                <Badge size="lg" style={BADGE_COLORS.sent}>We sent this</Badge>
                <Text size="md">
                  We sent this on {result.date}: &ldquo;{result.subject}&rdquo;
                </Text>
              </Stack>
            )}
            {result.codeVerdict === "no-record" && (
              <Stack gap="xs">
                <Badge size="lg" style={BADGE_COLORS.noRecord}>No record</Badge>
                <Text size="md">We have no record of this message.</Text>
              </Stack>
            )}
            {result.codeVerdict === "no-code" && (
              <Stack gap="xs">
                <Badge size="lg" style={BADGE_COLORS.neutral}>No reference code</Badge>
                <Text size="md">
                  No reference code — real Harborlight messages always include one.
                </Text>
              </Stack>
            )}

            {result.linkVerdict === "flagged" && (
              <Stack gap="xs">
                <Badge size="lg" style={BADGE_COLORS.danger}>Dangerous link found</Badge>
                <Text size="md">
                  The message contains a link that has been flagged as dangerous.
                </Text>
              </Stack>
            )}
            {result.linkVerdict === "not-flagged" && (
              <Text size="md" c="dimmed">
                No dangerous links were detected. This does not mean the message is safe.
              </Text>
            )}

            {isSuspicious && (
              <Alert
                color="harbor-amber"
                variant="light"
                icon={<IconAlertTriangle size={20} />}
                title="This message shows warning signs"
                styles={{
                  title: { color: "var(--mantine-color-dark-9)" },
                  message: { color: "var(--mantine-color-dark-9)" },
                }}
              >
                <Stack gap="sm" mt="xs">
                  <CallUsCard variant="plain" />
                  <Button
                    component="a"
                    href={BANK_PHONE_HREF}
                    variant="filled"
                    size="lg"
                    color="harbor-navy"
                  >
                    Call us
                  </Button>
                  {hasHeldPayment && (
                    <Button
                      variant="outline"
                      color="red"
                      size="lg"
                      onClick={handleCancelPayment}
                    >
                      Cancel my held payment
                    </Button>
                  )}
                </Stack>
              </Alert>
            )}

            {!isSuspicious && (
              <Text size="md" c="dimmed">
                If something still doesn&apos;t feel right, call us on {BANK_PHONE_NUMBER}.
              </Text>
            )}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
