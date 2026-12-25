import { Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";
import { TONES, type ToneName } from "../lib/colors";

interface ScreenHeroProps {
  tone: ToneName;
  icon: ReactNode;
  title: string;
  subtitle?: string;
}

export function ScreenHero({ tone, icon, title, subtitle }: ScreenHeroProps) {
  const { backgroundColor, color } = TONES[tone];
  return (
    <Stack align="center" gap="sm" ta="center">
      <span
        aria-hidden="true"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 72,
          height: 72,
          borderRadius: "50%",
          backgroundColor,
          color,
        }}
      >
        {icon}
      </span>
      <Title order={2}>{title}</Title>
      {subtitle ? <Text size="md">{subtitle}</Text> : null}
    </Stack>
  );
}
