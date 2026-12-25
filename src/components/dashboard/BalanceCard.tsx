import { Group, Paper, Stack, Text, Title } from "@mantine/core";
import { BRAND_NAVY } from "../../lib/colors";
import { StatusChip } from "../StatusChip";

interface BalanceCardProps {
  firstName: string;
  /** Formatted balance, or null while it is not loaded. */
  balance: string | null;
  loading: boolean;
}

export function BalanceCard({ firstName, balance, loading }: BalanceCardProps) {
  return (
    // Paper is white by theme, so the navy is set here. The light text uses the navy ramp's pale shade.
    <Paper p="lg" radius="lg" style={{ backgroundColor: BRAND_NAVY }} c="white">
      <Stack gap="xs">
        <Group justify="space-between" align="center" wrap="nowrap">
          <Title order={2} fz="md" fw={400} c="harbor-navy.1">
            {`Welcome back, ${firstName}`}
          </Title>
          <StatusChip tone="teal">Demo</StatusChip>
        </Group>
        {balance ? (
          <Title order={1} c="white" mt="sm">
            {balance}
          </Title>
        ) : loading ? (
          <Text size="md" c="white" mt="sm">
            Loading your account…
          </Text>
        ) : null}
        <Text size="md" c="harbor-navy.1">
          Available balance
        </Text>
      </Stack>
    </Paper>
  );
}
