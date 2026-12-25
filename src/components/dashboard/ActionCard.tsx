import { Stack, Text, UnstyledButton } from "@mantine/core";
import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND_NAVY, TONES, type ToneName } from "../../lib/colors";

interface ActionCardProps {
  href: string;
  label: string;
  icon: ReactNode;
  /** "teal" marks the protective action; anything else is a plain white card. */
  tone?: ToneName;
}

export function ActionCard({ href, label, icon, tone }: ActionCardProps) {
  const fill = tone ? TONES[tone] : { backgroundColor: "#fff", color: BRAND_NAVY };
  return (
    <UnstyledButton
      component={Link}
      href={href}
      mih={88}
      p="md"
      style={{
        backgroundColor: fill.backgroundColor,
        color: fill.color,
        border: `1px solid ${tone ? fill.color : "#DDE2E8"}`,
        borderRadius: "var(--mantine-radius-lg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Stack gap="xs" align="center">
        <span aria-hidden="true" style={{ display: "inline-flex" }}>
          {icon}
        </span>
        <Text size="md" fw={700} ta="center" c="inherit">
          {label}
        </Text>
      </Stack>
    </UnstyledButton>
  );
}
