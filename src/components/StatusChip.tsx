import { Badge } from "@mantine/core";
import type { ReactNode } from "react";
import type { ToneName } from "../lib/colors";

interface StatusChipProps {
  tone: ToneName;
  children: ReactNode;
}

// The theme maps each Tone name to a Badge variant, so no color is set here.
export function StatusChip({ tone, children }: StatusChipProps) {
  return <Badge variant={tone}>{children}</Badge>;
}
