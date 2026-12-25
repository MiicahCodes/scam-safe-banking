"use client";

// The reference code and message form, plus its result. Used on /check and,
// inline, on the Scam questions screen so the user never leaves the payment.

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
import { ApiErrorNote } from "./ApiErrorNote";
import { CallUsCard } from "./CallUsCard";
import { useMessageChecker } from "../lib/useMessageChecker";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";

export function MessageChecker() {
  const checker = useMessageChecker();
  const { result } = checker;

  return (
    <Stack gap="lg">
      <Paper p="lg" withBorder>
        <form onSubmit={checker.submit} noValidate>
          <Stack gap="md">
            <TextInput
              label="Reference code"
              placeholder="HBL-2026-0892"
              description="A code like HBL-YYYY-NNNN — shown at the top of real messages"
              value={checker.code}
              onChange={(e) => checker.setCode(e.currentTarget.value)}
              size="md"
            />

            <Textarea
              label="Paste the message here"
              placeholder="Paste the full message text…"
              minRows={5}
              value={checker.body}
              onChange={(e) => checker.setBody(e.currentTarget.value)}
              error={checker.bodyError}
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
                <Badge size="lg" variant="sent">We sent this</Badge>
                <Text size="md">
                  We sent this on {result.date}: &ldquo;{result.subject}&rdquo;
                </Text>
              </Stack>
            )}
            {result.codeVerdict === "no-record" && (
              <Stack gap="xs">
                <Badge size="lg" variant="noRecord">No record</Badge>
                <Text size="md">We have no record of this message.</Text>
              </Stack>
            )}
            {result.codeVerdict === "no-code" && (
              <Stack gap="xs">
                <Badge size="lg" variant="neutral">No reference code</Badge>
                <Text size="md">
                  No reference code — real Harborlight messages always include one.
                </Text>
              </Stack>
            )}

            {result.linkVerdict === "flagged" && (
              <Stack gap="xs">
                <Badge size="lg" variant="danger">Dangerous link found</Badge>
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

            {checker.isSuspicious && (
              <Alert
                icon={<IconAlertTriangle size={20} />}
                title="This message shows warning signs"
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
                  {checker.hasHeldPayment && (
                    <Button
                      variant="outline"
                      color="red"
                      size="lg"
                      loading={checker.cancelling}
                      onClick={checker.cancel}
                    >
                      Cancel my held payment
                    </Button>
                  )}
                  {checker.cancelError && <ApiErrorNote message={checker.cancelError} />}
                </Stack>
              </Alert>
            )}

            {!checker.isSuspicious && (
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
