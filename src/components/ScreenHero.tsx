import type { ReactNode } from "react";
import type { ToneName } from "../lib/colors";

interface ScreenHeroProps {
  tone: ToneName;
  icon: ReactNode;
  title: string;
  subtitle?: string;
}

// Stub for the test step.
export function ScreenHero(props: ScreenHeroProps) {
  void props;
  return null;
}
