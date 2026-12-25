import { Button, Text } from "@mantine/core";
import { IconPhone } from "@tabler/icons-react";
import { BANK_PHONE_HREF } from "../lib/bank";

interface PhoneButtonProps {
  variant: "filled" | "outline" | "link";
  label: string;
  sublabel?: string;
}

export function PhoneButton({ variant, label, sublabel }: PhoneButtonProps) {
  return (
    <Button
      component="a"
      href={BANK_PHONE_HREF}
      variant={variant === "link" ? "subtle" : variant}
      mih={44}
      h="auto"
      py="xs"
      fz="md"
      leftSection={<IconPhone size={20} aria-hidden="true" />}
    >
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", whiteSpace: "normal" }}>
        <span>{label}</span>
        {sublabel ? (
          <Text component="span" size="md" c="inherit">
            {sublabel}
          </Text>
        ) : null}
      </span>
    </Button>
  );
}
