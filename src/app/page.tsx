"use client";

import { Button, Container, SimpleGrid, Stack, Text } from "@mantine/core";
import { IconSend, IconShieldCheck } from "@tabler/icons-react";
import { ApiErrorNote } from "../components/ApiErrorNote";
import { ActionCard } from "../components/dashboard/ActionCard";
import { BalanceCard } from "../components/dashboard/BalanceCard";
import { EmptyPayments } from "../components/dashboard/EmptyPayments";
import { PaymentList } from "../components/dashboard/PaymentList";
import { BRAND_NAVY } from "../lib/colors";
import { formatCents } from "../lib/format";
import { useAccountSummary } from "../lib/useAccountSummary";
import { useResetDemo } from "../lib/useResetDemo";
import { useReviewHeldPayment } from "../lib/useReviewHeldPayment";

// Shown until the summary arrives, so the greeting never flashes empty.
const DEMO_FIRST_NAME = "Margaret";

export default function DashboardPage() {
  const { summary, loading, error, reload } = useAccountSummary();
  const reset = useResetDemo(reload);
  const review = useReviewHeldPayment();

  const firstName = summary?.ownerName.split(/\s+/)[0] || DEMO_FIRST_NAME;
  const payments = summary?.recentPayments ?? [];

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <BalanceCard
          firstName={firstName}
          balance={summary ? formatCents(summary.balanceCents) : null}
          loading={loading}
        />

        {error && (
          <Stack gap="sm" align="flex-start">
            <ApiErrorNote message={error} />
            <Button variant="outline" size="lg" mih={44} onClick={reload}>
              Try again
            </Button>
          </Stack>
        )}

        <SimpleGrid cols={2}>
          <ActionCard href="/send" label="Send money" icon={<IconSend size={32} color={BRAND_NAVY} />} />
          <ActionCard
            href="/check"
            label="Check a message"
            tone="teal"
            icon={<IconShieldCheck size={32} />}
          />
        </SimpleGrid>
        <Text size="md" c="dimmed">
          Got a message that says it&apos;s from us? Check it here.
        </Text>

        {summary &&
          (payments.length === 0 ? (
            <EmptyPayments />
          ) : (
            <PaymentList payments={payments} onReview={review.review} busyId={review.busyId} />
          ))}
        {review.error && <ApiErrorNote message={review.error} />}

        {/* Demo control: low emphasis, kept away from the real actions. */}
        {summary?.demoMode && (
          <Stack gap="xs" align="flex-start">
            <Button variant="subtle" size="lg" mih={44} onClick={reset.reset} loading={reset.busy}>
              Reset demo
            </Button>
            <Text size="md" c="dimmed">Puts the demo back the way it started.</Text>
            {reset.error && <ApiErrorNote message={reset.error} />}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
