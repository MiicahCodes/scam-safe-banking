"use client";

import {
  Button,
  Container,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import Link from "next/link";

export default function CancelledPage() {
  return (
    <Container size="xs" py="xl">
      <Stack gap="lg" align="center">
        <ThemeIcon size={72} radius="xl" color="gray" variant="light">
          <IconX size={40} />
        </ThemeIcon>

        <Title order={2} ta="center">Payment cancelled</Title>

        <Text size="md" ta="center">
          Payment cancelled — nothing was sent.
        </Text>

        <Button
          component={Link}
          href="/"
          variant="outline"
          size="lg"
          mt="md"
        >
          Back to account
        </Button>
      </Stack>
    </Container>
  );
}
