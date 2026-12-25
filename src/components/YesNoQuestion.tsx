import { useEffect, useRef, type ReactNode } from "react";
import { SegmentedControl, Stack, Text } from "@mantine/core";
import type { Answer } from "../types/payment";
interface YesNoQuestionProps {
  text: string;
  value: Answer;
  onChange: (value: Answer) => void;
  /** Anything that belongs under this question, such as the inline message check. */
  children?: ReactNode;
}
export function YesNoQuestion({ text, value, onChange, children }: YesNoQuestionProps) {
  const control = useRef<HTMLDivElement>(null);
  // The chosen option is bold as well as outlined and filled, so colour is never the only signal.
  // Mantine styles every label alike, so the weight is set per label here.
  useEffect(() => {
    control.current?.querySelectorAll<HTMLElement>("label").forEach((label) => {
      label.style.fontWeight = label.hasAttribute("data-active") ? "700" : "400";
    });
  }, [value]);
  return (
    <Stack gap="sm">
      <Text size="lg" fw={600}>{text}</Text>
      <SegmentedControl
        ref={control}
        // Without a name, a screen reader announces only "Yes, No" and not which question it answers.
        aria-label={text}
        value={value ?? ""}
        onChange={(chosen) => onChange(chosen as Answer)}
        data={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
      />
      {children}
    </Stack>
  );
}
