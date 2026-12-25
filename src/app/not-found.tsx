import type { Metadata } from "next";
import { Container, Paper, Stack } from "@mantine/core";
import { IconMapQuestion } from "@tabler/icons-react";
import { BackToAccountButton } from "../components/BackToAccountButton";
import { PhoneButton } from "../components/PhoneButton";
import { ScreenHero } from "../components/ScreenHero";
import { BANK_PHONE_NUMBER } from "../lib/bank";

// The title template does not apply to a file beside the root layout, so the full title is set here.
export const metadata: Metadata = { title: "Page not found · Harborlight Bank" };

export default function NotFound() {
  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <ScreenHero
          tone="info"
          icon={<IconMapQuestion size={36} />}
          title="We can't find that page"
          subtitle="The link may be old or typed wrong."
        />
        <Paper p="lg" bg="white" withBorder>
          <Stack gap="md">
            <BackToAccountButton />
            <PhoneButton variant="outline" label={`Call ${BANK_PHONE_NUMBER}`} />
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
