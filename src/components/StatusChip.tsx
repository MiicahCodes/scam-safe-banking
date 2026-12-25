import type { ReactNode } from "react";
import type { ToneName } from "../lib/colors";

interface StatusChipProps {
  tone: ToneName;
  children: ReactNode;
}

// Stub for the test step. The code step renders a Mantine Badge with the Tone as its variant.
export function StatusChip(props: StatusChipProps) {
  void props;
  return null;
}
