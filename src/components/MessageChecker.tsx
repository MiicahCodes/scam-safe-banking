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
import { IconAlertTriangle, IconCircleCheck, IconInfoCircle } from "@tabler/icons-react";
import { ApiErrorNote } from "./ApiErrorNote";
import { CallUsCard } from "./CallUsCard";
import { useMessageChecker } from "../lib/useMessageChecker";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";
import { formatLongDate } from "../lib/format";
import { describeLinkVerdict, describePhoneVerdict } from "../lib/messageFindingText";

export function MessageChecker() {
  const checker = useMessageChecker();
  const { result } = checker;
  const linkText = result ? describeLinkVerdict(result.linkVerdict) : null;
  const phoneText = result ? describePhoneVerdict(result.phoneVerdict) : null;

  return (
    <Stack gap="lg">
      <Paper p="lg" withBorder>
        <Stack gap="sm" role="group" aria-label="Try a sample message">
          <Text fw={600} size="md">Try a sample message</Text>
          {SAMPLE_MESSAGES.map((sample) => (
            <Button
              key={sample.id}
              variant="outline"
              size="lg"
              mih={44}
              fullWidth
              disabled={checker.checking}
              onClick={() => checker.runSample(sample)}
            >
              {sample.label}
            </Button>
          ))}
        </Stack>
      </Paper>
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

            <Button
              type="submit"
              variant="filled"
              size="lg"
              mih={44}
              fullWidth
              loading={checker.checking}
            >
              Check this message
            </Button>
            {checker.checkError && <ApiErrorNote message={checker.checkError} />}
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
                  We sent this on {result.sentAt ? formatLongDate(result.sentAt) : "an earlier date"}: &ldquo;
                  {result.subject}&rdquo;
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
                  No reference code — real Harborlight messages always include a reference code.
                </Text>
              </Stack>
            )}

            {linkText && (
              <Stack gap="xs">
                {result.linkVerdict === "flagged" && (
                  <Badge size="lg" variant="danger" leftSection={<IconAlertTriangle size={16} />}>
                    Dangerous link found
                  </Badge>
                )}
                {result.linkVerdict === "not-flagged" && (
                  <Badge size="lg" variant="neutral" leftSection={<IconCircleCheck size={16} />}>
                    No dangerous links detected
                  </Badge>
                )}
                {result.linkVerdict === "could-not-check" && (
                  <Badge size="lg" variant="neutral" leftSection={<IconInfoCircle size={16} />}>
                    Links not checked
                  </Badge>
                )}
                <Text size="md">{linkText}</Text>
              </Stack>
            )}
            {phoneText && (
              <Stack gap="xs">
                {result.phoneVerdict === "reported" && (
                  <Badge size="lg" variant="neutral" leftSection={<IconInfoCircle size={16} />}>
                    Number reported by others
                  </Badge>
                )}
                {result.phoneVerdict === "not-found" && (
                  <Badge size="lg" variant="neutral" leftSection={<IconCircleCheck size={16} />}>
                    Number not found in reports
                  </Badge>
                )}
                {result.phoneVerdict === "could-not-check" && (
                  <Badge size="lg" variant="neutral" leftSection={<IconInfoCircle size={16} />}>
                    Numbers not checked
                  </Badge>
                )}
                <Text size="md">{phoneText}</Text>
              </Stack>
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
                    mih={44}
                    color="harbor-navy"
                  >
                    Call us
                  </Button>
                  {checker.hasHeldPayment && (
                    <Button
                      variant="outline"
                      color="red"
                      size="lg"
                      mih={44}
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
