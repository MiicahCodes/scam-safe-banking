"use client";

// What a message check found: one banner, then a card with a row for each finding, then the buttons.

import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import {
  IconAlertTriangle,
  IconClock,
  IconCloudOff,
  IconFileSearch,
  IconGift,
  IconHelp,
  IconLink,
  IconPhone,
} from "@tabler/icons-react";
import type { ReactNode } from "react";
import { ApiErrorNote } from "./ApiErrorNote";
import { Banner } from "./Banner";
import { FindingRow } from "./FindingRow";
import { PhoneButton } from "./PhoneButton";
import { BANK_PHONE_NUMBER } from "../lib/bank";
import { formatLongDate } from "../lib/format";
import {
  checkBanner,
  describeScamKeywords,
  describeSentMatchPrompt,
  findingTone,
  LINK_FINDINGS,
  PHONE_FINDINGS,
  type CheckBanner,
} from "../lib/messageFindingText";
import type { useMessageChecker } from "../lib/useMessageChecker";
import type { MessageCheckResult } from "../types/messageCheck";

const ICON_SIZE = 24;

type Checker = ReturnType<typeof useMessageChecker>;

const BANNER_ICONS: Record<CheckBanner["icon"], ReactNode> = {
  alert: <IconAlertTriangle size={ICON_SIZE} />,
  "cloud-off": <IconCloudOff size={ICON_SIZE} />,
  "file-search": <IconFileSearch size={ICON_SIZE} />,
};

function ResultBanner({ result }: { result: MessageCheckResult }) {
  const banner = checkBanner(result);
  if (!banner) return null;
  return (
    <Banner
      tone={banner.tone}
      icon={BANNER_ICONS[banner.icon]}
      title={banner.title}
      role={banner.tone === "danger" ? "alert" : "status"}
    >
      {banner.text}
    </Banner>
  );
}

function CodeRow({ result }: { result: MessageCheckResult }) {
  const icon = <IconFileSearch size={ICON_SIZE} />;
  const tone = findingTone("code", result.codeVerdict);
  if (result.codeVerdict === "sent") {
    const prompt = describeSentMatchPrompt();
    const date = result.sentAt ? formatLongDate(result.sentAt) : "an earlier date";
    return (
      <Stack gap="sm">
        <FindingRow icon={icon} tone={tone} label="We sent this">
          {`We sent this on ${date}: “${result.subject}”`}
        </FindingRow>
        <Paper p="md" radius="md" bg="gray.0">
          <Stack gap={4}>
            <Text size="md" fw={600}>{prompt.question}</Text>
            <Group wrap="nowrap" align="flex-start" gap="sm">
              <IconHelp size={20} aria-hidden />
              <Text size="md">{prompt.warning}</Text>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    );
  }
  if (result.codeVerdict === "no-record") {
    return (
      <FindingRow icon={icon} tone={tone} label="No record">
        We have no record of this message.
      </FindingRow>
    );
  }
  return (
    <FindingRow icon={icon} tone={tone} label="No reference code">
      No reference code — real Harborlight messages always include a reference code.
    </FindingRow>
  );
}

function LinkRow({ result }: { result: MessageCheckResult }) {
  const icon = <IconLink size={ICON_SIZE} />;
  if (result.linkVerdict === "could-not-check") {
    return (
      <FindingRow icon={icon} tone="info" label="Couldn't check links right now">
        Don&apos;t open them until you&apos;re sure.
      </FindingRow>
    );
  }
  const finding = LINK_FINDINGS[result.linkVerdict];
  if (!finding) return null;
  return (
    <FindingRow icon={icon} tone={finding.tone} label={finding.label}>
      {finding.sentence}
    </FindingRow>
  );
}

function PhoneRow({ result }: { result: MessageCheckResult }) {
  const icon = <IconPhone size={ICON_SIZE} />;
  if (result.phoneVerdict === "could-not-check") {
    return (
      <FindingRow icon={icon} tone="info" label="Couldn't check phone numbers right now">
        Don&apos;t call them until you&apos;re sure.
      </FindingRow>
    );
  }
  const finding = PHONE_FINDINGS[result.phoneVerdict];
  if (!finding) return null;
  return (
    <FindingRow icon={icon} tone={finding.tone} label={finding.label}>
      {finding.sentence}
    </FindingRow>
  );
}

function ScamWordRows({ keywords }: { keywords: string[] }) {
  return (
    <>
      {describeScamKeywords(keywords).map((note) => (
        <FindingRow
          key={note.text}
          icon={note.kind === "payment" ? <IconGift size={ICON_SIZE} /> : <IconClock size={ICON_SIZE} />}
          tone="held"
          label={note.kind === "payment" ? "Gift cards or crypto" : "Rushing you"}
        >
          {note.text}
        </FindingRow>
      ))}
    </>
  );
}

function ResultButtons({ checker }: { checker: Checker }) {
  const primary = checker.isSuspicious || checker.couldNotCheck;
  return (
    <Stack gap="sm" align="stretch">
      {primary ? (
        <PhoneButton variant="filled" label={`Call us: ${BANK_PHONE_NUMBER}`} />
      ) : (
        <PhoneButton variant="outline" label="Still unsure? Call us" />
      )}
      {checker.couldNotCheck && (
        <Button variant="outline" size="lg" mih={44} loading={checker.checking} onClick={checker.retry}>
          Try again
        </Button>
      )}
      {checker.isSuspicious && checker.hasHeldPayment && (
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
      {!checker.isSuspicious && (
        <Text size="md" c="dimmed">
          If something still doesn&apos;t feel right, call us on {BANK_PHONE_NUMBER}.
        </Text>
      )}
    </Stack>
  );
}

export function CheckResults({ checker }: { checker: Checker }) {
  const { result } = checker;
  if (!result) return null;
  return (
    <Stack gap="md">
      <ResultBanner result={result} />
      <Paper p="lg" bg="white" withBorder>
        <Stack gap="lg">
          <Title order={3}>What we found</Title>
          <CodeRow result={result} />
          <LinkRow result={result} />
          <PhoneRow result={result} />
          <ScamWordRows keywords={result.scamKeywords ?? []} />
        </Stack>
      </Paper>
      <ResultButtons checker={checker} />
    </Stack>
  );
}
