import { Group, Text } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";

/** Shows why a call to the server failed. The icon and the words carry the meaning, not colour. */
export function ApiErrorNote({ message }: { message: string }) {
  return (
    <Group gap="xs" wrap="nowrap" align="flex-start" role="alert">
      <IconAlertCircle size={22} aria-hidden="true" style={{ flexShrink: 0 }} />
      <Text size="md">{message}</Text>
    </Group>
  );
}
