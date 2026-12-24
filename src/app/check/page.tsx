"use client";

import {
  Alert,
  Anchor,
  Badge,
  Button,
  Container,
  Paper,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";
import { fakeMessageCheck } from "../../lib/fakeDecisions";
import type { MessageCheckResult } from "../../lib/fakeDecisions";
import { usePrototype } from "../../lib/prototypeState";

const BANK_PHONE = "1-800-555-0199";

export default function CheckPage() {
  const { paymentStatus, setPaymentStatus, setMessageCheckVerdict, clearPayment } =
    usePrototype();

  const [code, setCode] = useState("");
  const [body, setBody] = useState("");
  const [bodyError, setBodyError] = useState<string | null>(null);
  const [result, setResult] = useState<MessageCheckResult | null>(null);

  const hasHeldPayment = paymentStatus === "held";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBodyError(null);

    if (!body.trim()) {
      setBodyError("Please paste the message you want to check.");
      return;
    }

    const checkResult = fakeMessageCheck(code, body);
    setResult(checkResult);
    setMessageCheckVerdict(
      checkResult.urlVerdict === "suspicious-url"
        ? "suspicious-url"
        : checkResult.verdict,
    );
  }

  function handleCancelPayment() {
    setPaymentStatus("cancelled");
    clearPayment();
  }

  const isSuspicious =
    result !== null &&
    (result.verdict === "no-record" ||
      result.verdict === "no-code" ||
      result.urlVerdict === "suspicious-url");

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} href="/" size="md">← Back to account</Anchor>
        <Title order={2}>Check a message</Title>
        <Text size="md">
          If you&apos;ve received a message claiming to be from Harborlight Bank, you
          can check it here.
        </Text>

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

        {/* Results */}
        {result && (
          <Paper p="lg" withBorder>
            <Stack gap="md">
              <Title order={3}>What we found</Title>

              {/* Reference code verdict */}
              {result.verdict === "sent" && (
                <Stack gap="xs">
                  <Badge color="green" size="lg">We sent this</Badge>
                  <Text size="md">
                    We sent this on {result.date}: &ldquo;{result.subject}&rdquo;
                  </Text>
                </Stack>
              )}
              {result.verdict === "no-record" && (
                <Stack gap="xs">
                  <Badge color="harbor-amber" size="lg">No record</Badge>
                  <Text size="md">We have no record of this message.</Text>
                </Stack>
              )}
              {result.verdict === "no-code" && (
                <Stack gap="xs">
                  <Badge color="gray" size="lg">No reference code</Badge>
                  <Text size="md">
                    No reference code — real Harborlight messages always include one.
                  </Text>
                </Stack>
              )}

              {/* URL findings */}
              {result.urlVerdict === "suspicious-url" && (
                <Stack gap="xs">
                  <Badge color="red" size="lg">Dangerous link found</Badge>
                  <Text size="md">
                    The message contains a link that has been flagged as dangerous.
                  </Text>
                </Stack>
              )}
              {result.urlVerdict === "ok" && (
                <Text size="sm" c="dimmed">
                  No dangerous links were detected. This does not mean the message is safe.
                </Text>
              )}

              {/* Suspicious result warning */}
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
                    <Text size="md" fw={700}>{BANK_PHONE}</Text>
                    <Text size="sm">Or use the number on the back of your card.</Text>
                    <Button variant="filled" size="lg" color="harbor-navy">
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

              {/* Clean result note */}
              {!isSuspicious && (
                <Text size="sm" c="dimmed">
                  If something still doesn&apos;t feel right, call us on {BANK_PHONE}.
                </Text>
              )}
            </Stack>
          </Paper>
        )}
      </Stack>
    </Container>
  );
}
