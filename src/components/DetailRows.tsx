import type { ReactNode } from "react";

interface DetailRowsProps {
  rows: { label: string; value: ReactNode }[];
}

// Stub for the test step.
export function DetailRows(props: DetailRowsProps) {
  void props;
  return null;
}
