"use client";

import Link from "next/link";
import { Button, Container, Paper, Stack } from "@mantine/core";
import { IconCircleX, IconHeart } from "@tabler/icons-react";
import { BANK_PHONE_NUMBER } from "../../lib/bank";
import { Banner } from "../../components/Banner";
import { PhoneButton } from "../../components/PhoneButton";
import { ScreenHero } from "../../components/ScreenHero";

export default function CancelledPage() {
  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <ScreenHero
          tone="info"
          icon={<IconCircleX size={36} />}
          title="Payment cancelled"
          subtitle="Nothing was sent. Your balance hasn't changed."
        />
        <Paper p="lg" bg="white" withBorder>
          <Stack gap="md">
            <Banner
              tone="teal"
              icon={<IconHeart size={24} />}
              title="Good call. If someone is pressuring you, it's always OK to stop and talk to us."
            />
            <PhoneButton variant="filled" label={`Call ${BANK_PHONE_NUMBER}`} />
          </Stack>
        </Paper>
        <Button component={Link} href="/" variant="outline" size="lg" fullWidth>
          Back to account
        </Button>
      </Stack>
    </Container>
  );
}
