import { Group, Text } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";

/** Calm explanation under a question; the icon is decoration, the text carries the meaning. */
export function AnswerNote({ text }: { text: string }) {
  return (
    <Group data-testid="answer-note" gap="sm" wrap="nowrap" align="flex-start">
      <IconInfoCircle size={24} aria-hidden="true" style={{ flexShrink: 0 }} />
      <Text size="md">{text}</Text>
    </Group>
  );
}
