"use client";

import {
  Anchor,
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
              <Badge color="gray" variant="light">Demo</Badge>
            </Group>
            <Text size="sm" c="dimmed">Harborlight Bank — demo account</Text>
            <Title order={1} mt="sm">{formatCents(AVAILABLE_BALANCE_CENTS)}</Title>
            <Text size="sm" c="dimmed">Available balance</Text>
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

        {/* Check a message link */}
        <Anchor component={Link} href="/check" size="md">
          ← Check a message
        </Anchor>
      </Stack>
    </Container>
  );
}
