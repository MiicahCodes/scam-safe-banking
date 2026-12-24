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
import { BADGE_COLORS } from "../lib/colors";
import { AVAILABLE_BALANCE_CENTS, RECENT_PAYMENTS } from "../lib/prototypeData";

function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export default function DashboardPage() {
  const rows = RECENT_PAYMENTS.map((p) => (
    <Table.Tr key={`${p.payee}-${p.date}`}>
      <Table.Td>
        <Text size="md">{p.date}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="md">{p.payee}</Text>
      </Table.Td>
      <Table.Td ta="right">
        <Text size="md">{formatCents(p.amountCents)}</Text>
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
              <Title order={2}>Good morning, Margaret</Title>
              <Badge style={BADGE_COLORS.neutral}>Demo</Badge>
            </Group>
            <Text size="md" c="dimmed">Harborlight Bank — demo account</Text>
            <Title order={1} mt="sm">{formatCents(AVAILABLE_BALANCE_CENTS)}</Title>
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
            <Table>
              <Table.Tbody>{rows}</Table.Tbody>
            </Table>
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
      </Stack>
    </Container>
  );
}
