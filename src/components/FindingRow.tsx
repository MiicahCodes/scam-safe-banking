import { Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { StatusChip } from "./StatusChip";
import { TONES, type ToneName } from "../lib/colors";

interface FindingRowProps {
  icon: ReactNode;
  tone: ToneName;
  label: string;
  children: ReactNode;
}

export function FindingRow({ icon, tone, label, children }: FindingRowProps) {
  return (
    <Group wrap="nowrap" align="flex-start" gap="md">
      <span aria-hidden="true" style={{ display: "inline-flex", flexShrink: 0, color: TONES[tone].color }}>
        {icon}
      </span>
      <Stack gap={4} align="flex-start">
        <StatusChip tone={tone}>{label}</StatusChip>
        <Text size="md">{children}</Text>
      </Stack>
    </Group>
  );
}
