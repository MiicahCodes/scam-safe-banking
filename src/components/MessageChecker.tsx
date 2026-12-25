"use client";

// The reference code and message form, plus its result. Used on /check and,
// inline, on the Scam questions screen so the user never leaves the payment.

import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertTriangle, IconInfoCircle } from "@tabler/icons-react";
import { ApiErrorNote } from "./ApiErrorNote";
import { CallUsCard } from "./CallUsCard";
import { useMessageChecker } from "../lib/useMessageChecker";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";
import { formatLongDate } from "../lib/format";
import {
  LINK_FINDINGS,
  describeScamKeywords,
  describeSentMatchPrompt,
  PHONE_FINDINGS,
  type VerdictFinding,
} from "../lib/messageFindingText";

function FindingBlock({ finding, danger = false }: { finding: VerdictFinding | null; danger?: boolean }) {
  if (!finding) return null;
  const Icon = finding.icon === "alert" ? IconAlertTriangle : IconInfoCircle;
  return (
    <Stack gap="xs">
      <Badge size="lg" variant={danger ? "danger" : "neutral"} leftSection={<Icon size={16} />}>
        {finding.label}
      </Badge>
      <Text size="md">{finding.sentence}</Text>
    </Stack>
  );
}

export function MessageChecker() {
  const checker = useMessageChecker();
  const { result } = checker;
  const linkFinding = result ? LINK_FINDINGS[result.linkVerdict] : null;
  const phoneFinding = result ? PHONE_FINDINGS[result.phoneVerdict] : null;
  const matchPrompt = describeSentMatchPrompt();
  const scamNotes = describeScamKeywords(result?.scamKeywords ?? []);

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
                <Text size="md" fw={600}>{matchPrompt.question}</Text>
                <Group gap="xs" wrap="nowrap" align="flex-start">
                  <IconInfoCircle size={20} aria-hidden />
                  <Text size="md">{matchPrompt.warning}</Text>
                </Group>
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

            <FindingBlock finding={linkFinding} danger={result.linkVerdict === "flagged"} />
            <FindingBlock finding={phoneFinding} />
            {scamNotes.map((note) => (
              <Group key={note.text} gap="xs" wrap="nowrap" align="flex-start">
                <IconInfoCircle size={20} aria-hidden />
                <Text size="md" style={{ fontSize: "var(--mantine-font-size-md)" }}>
                  {note.text}
                </Text>
              </Group>
            ))}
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
