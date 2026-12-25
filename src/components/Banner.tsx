import { Group, Paper, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { TONES, type ToneName } from "../lib/colors";

interface BannerProps {
  tone: ToneName;
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  role?: "alert" | "status";
}

export function Banner({ tone, icon, title, children, role = "status" }: BannerProps) {
  const { backgroundColor, color } = TONES[tone];
  return (
    <Paper p="md" radius="lg" role={role} style={{ backgroundColor, color }}>
      <Group wrap="nowrap" align="flex-start" gap="md">
        <span aria-hidden="true" style={{ display: "inline-flex", flexShrink: 0, paddingTop: 2 }}>
          {icon}
        </span>
        <div>
          <Text fw={700} size="md" c="inherit">
            {title}
          </Text>
          {children ? (
            <Text size="md" c="inherit">
              {children}
            </Text>
          ) : null}
        </div>
      </Group>
    </Paper>
  );
}
