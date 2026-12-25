"use client";

import {
  Badge,
  Button,
  Container,
  Group,
  Paper,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import Link from "next/link";
import { IconAlertTriangle } from "@tabler/icons-react";
import { ApiErrorNote } from "../components/ApiErrorNote";
import { formatCents, formatDate } from "../lib/format";
import { useAccountSummary } from "../lib/useAccountSummary";
import { useResetDemo } from "../lib/useResetDemo";
import { useReviewHeldPayment } from "../lib/useReviewHeldPayment";

export default function DashboardPage() {
  const { summary, loading, error, reload } = useAccountSummary();
  const reset = useResetDemo(reload);
  const review = useReviewHeldPayment();

  const rows = (summary?.recentPayments ?? []).map((p) => (
    <Table.Tr key={p.id}>
      <Table.Td>
        <Text size="md">{formatDate(p.createdAt)}</Text>
      </Table.Td>
      <Table.Td>
        <Group gap="xs">
          <Text size="md">{p.payee}</Text>
          {p.status === "held" && (
            <Badge
              color="harbor-amber"
              c="harbor-navy.9"
              size="lg"
              leftSection={<IconAlertTriangle size={16} aria-hidden="true" />}
            >
              On hold
            </Badge>
          )}
        </Group>
      </Table.Td>
      <Table.Td ta="right">
        <Text size="md">{formatCents(p.amountCents)}</Text>
      </Table.Td>
      <Table.Td>
        {p.status === "held" && (
          <Button
            variant="outline"
            size="lg"
            mih={44}
            onClick={() => review.review(p.id)}
            loading={review.busyId === p.id}
          >
            Review payment
          </Button>
        )}
      </Table.Td>
    </Table.Tr>
  ));

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        {/* Balance card */}
        <Paper p="lg" withBorder>
          <Stack gap="xs">
            <Group justify="space-between" align="baseline">
              <Title order={2}>Welcome back, Margaret</Title>
              <Badge variant="neutral">Demo</Badge>
            </Group>
            <Text size="md" c="dimmed">Harborlight Bank — demo account</Text>
            {summary ? (
              <Title order={1} mt="sm">{formatCents(summary.balanceCents)}</Title>
            ) : loading ? (
              <Text size="md" mt="sm">Loading your account…</Text>
            ) : (
              <Stack gap="sm" mt="sm">
                <ApiErrorNote message={error ?? ""} />
                <Button variant="outline" size="lg" mih={44} onClick={reload}>
                  Try again
                </Button>
              </Stack>
            )}
            <Text size="md" c="dimmed">Available balance</Text>
          </Stack>
        </Paper>

        {/* Primary action */}
        <Button
          component={Link}
          href="/send"
          variant="filled"
          fullWidth
          size="lg"
        >
          Send money
        </Button>

        {/* Recent payments */}
        <Paper p="lg" withBorder>
          <Stack gap="md">
            <Title order={3}>Recent payments</Title>
            {summary &&
              (rows.length === 0 ? (
                <Text size="md">No recent payments yet.</Text>
              ) : (
                <Table>
                  <Table.Tbody>{rows}</Table.Tbody>
                </Table>
              ))}
            {review.error && <ApiErrorNote message={review.error} />}
          </Stack>
        </Paper>

        {/* Check a message: a card, so it is easy to find. No arrow, which would read as "back". */}
        <Paper p="lg" withBorder>
          <Stack gap="md">
            <Title order={3}>Check a message</Title>
            <Text size="md">Got a message that says it&apos;s from us? Check it here.</Text>
            <Button component={Link} href="/check" variant="outline" size="lg">
              Check a message
            </Button>
          </Stack>
        </Paper>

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
