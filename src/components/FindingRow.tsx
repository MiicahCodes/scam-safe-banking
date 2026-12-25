import type { ReactNode } from "react";
import type { ToneName } from "../lib/colors";

interface FindingRowProps {
  icon: ReactNode;
  tone: ToneName;
  label: string;
  children: ReactNode;
}

// Stub for the test step.
export function FindingRow(props: FindingRowProps) {
  void props;
  return null;
}
