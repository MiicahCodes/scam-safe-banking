import type { ReactNode } from "react";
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
  return (
    <Stack gap="sm">
      <Text size="md" fw={500}>{text}</Text>
      <SegmentedControl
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
