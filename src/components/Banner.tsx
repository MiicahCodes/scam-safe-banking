import type { ReactNode } from "react";
import type { ToneName } from "../lib/colors";

interface BannerProps {
  tone: ToneName;
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  role?: "alert" | "status";
}

// Stub for the test step.
export function Banner(props: BannerProps) {
  void props;
  return null;
}
