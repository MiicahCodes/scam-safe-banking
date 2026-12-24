"use client";

import { Anchor, Container, Stack, Text, Title } from "@mantine/core";
import Link from "next/link";
import { MessageChecker } from "../../components/MessageChecker";

export default function CheckPage() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} href="/" size="md">← Back to account</Anchor>
        <Title order={2}>Check a message</Title>
        <Text size="md">
          If you&apos;ve received a message claiming to be from Harborlight Bank, you
          can check it here.
        </Text>

        <MessageChecker />
      </Stack>
    </Container>
  );
}
