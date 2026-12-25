"use client";

import { Anchor, Container, Group, Stack, Text, Title } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { MessageChecker } from "../../components/MessageChecker";

export default function CheckPage() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} href="/" size="md" mih={44} display="inline-flex" style={{ alignItems: "center" }}>
          <Group gap={6} wrap="nowrap" component="span">
            <IconArrowLeft size={20} aria-hidden />
            Back to account
          </Group>
        </Anchor>
        <Title order={2}>Check a message</Title>
        <Text size="md">
          Got a text or email that says it&apos;s from us? Paste it here and we&apos;ll look it over.
        </Text>

        <MessageChecker />
      </Stack>
    </Container>
  );
}
