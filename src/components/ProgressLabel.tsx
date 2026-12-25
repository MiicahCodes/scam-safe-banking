import { Group, Progress, Stack, Text } from "@mantine/core";
import type { AnsweredProgress } from "../lib/answeredProgress";

/** "<n> of <total> answered" with a teal bar. The text carries the meaning; the bar repeats it. */
export function ProgressLabel({ answered, total, percent }: AnsweredProgress) {
  return (
    <Stack gap="xs">
      <Group justify="space-between" wrap="nowrap">
        <Text size="md" c="dimmed">{`${answered} of ${total} answered`}</Text>
        <Text size="md" c="dimmed">A quick check</Text>
      </Group>
      <Progress value={percent} color="harbor-teal" size="md" radius="xl" aria-label="Questions answered" />
    </Stack>
  );
}
