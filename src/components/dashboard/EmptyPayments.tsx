import { Paper, Stack, Text, Title } from "@mantine/core";
import { IconReceipt } from "@tabler/icons-react";
import { BRAND_NAVY } from "../../lib/colors";

export function EmptyPayments() {
  return (
    <Paper p="lg" radius="lg" withBorder>
      <Stack align="center" gap="xs" ta="center">
        <IconReceipt size={40} color={BRAND_NAVY} aria-hidden="true" />
        <Title order={3}>No payments yet</Title>
        <Text size="md" c="dimmed">
          When you send money, it will show up here.
        </Text>
      </Stack>
    </Paper>
  );
}
