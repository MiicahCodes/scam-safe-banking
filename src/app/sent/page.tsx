"use client";

import {
  Button,
  Container,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";
import Link from "next/link";
import { usePrototype } from "../../lib/prototypeState";

function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export default function SentPage() {
  const { currentPayment } = usePrototype();

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg" align="center">
        <ThemeIcon size={72} radius="xl" color="harbor-navy" variant="filled">
          <IconCheck size={40} />
        </ThemeIcon>

        <Title order={2} ta="center">Payment sent</Title>

        {currentPayment ? (
          <Text size="md" ta="center">
            Your payment of {formatCents(currentPayment.amountCents)} to{" "}
            {currentPayment.payee} has been sent.
          </Text>
        ) : (
          <Text size="md" ta="center">Your payment has been sent.</Text>
        )}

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
