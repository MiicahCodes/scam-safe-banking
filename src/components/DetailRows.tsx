import { Box, Group } from "@mantine/core";
import type { ReactNode } from "react";

interface DetailRowsProps {
  rows: { label: string; value: ReactNode }[];
}

// A definition list: each label is a term and its value is the definition.
export function DetailRows({ rows }: DetailRowsProps) {
  return (
    <Box component="dl" m={0}>
      {rows.map((row, index) => (
        <Group
          key={row.label}
          justify="space-between"
          wrap="nowrap"
          align="flex-start"
          py="sm"
          style={index > 0 ? { borderTop: "1px solid #E3E6EA" } : undefined}
        >
          <Box component="dt" fz="md" c="dimmed">
            {row.label}
          </Box>
          <Box component="dd" m={0} fz="md" fw={700} ta="right">
            {row.value}
          </Box>
        </Group>
      ))}
    </Box>
  );
}
