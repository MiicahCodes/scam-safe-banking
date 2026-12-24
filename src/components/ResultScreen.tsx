import type { ReactNode } from "react";
import Link from "next/link";
import { Button, Container, Stack, Text, ThemeIcon, Title } from "@mantine/core";

interface ResultScreenProps {
  icon: ReactNode;
  iconColor: string;
  iconVariant: "filled" | "light";
  title: string;
  message: string;
}

/** The end-of-flow screen: an icon, a title, one line of text, and a way back to the account. */
export function ResultScreen({ icon, iconColor, iconVariant, title, message }: ResultScreenProps) {
  return (
    <Container size="xs" py="xl">
      <Stack gap="lg" align="center">
        <ThemeIcon size={72} radius="xl" color={iconColor} variant={iconVariant}>
          {icon}
        </ThemeIcon>

        <Title order={2} ta="center">{title}</Title>

        <Text size="md" ta="center">{message}</Text>

        <Button component={Link} href="/" variant="outline" size="lg" mt="md">
          Back to account
        </Button>
      </Stack>
    </Container>
  );
}
