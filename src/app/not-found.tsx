import type { Metadata } from "next";
import Link from "next/link";
import { Container, Stack, Title } from "@mantine/core";

// The title template does not apply to a file beside the root layout, so the full title is set here.
export const metadata: Metadata = { title: "Page not found · Harborlight Bank" };

// Temporary minimal body; the finished screen is built in task 12.
export default function NotFound() {
  return (
    <Container size="sm" py="xl">
      <Stack>
        <Title order={2}>We can&apos;t find that page</Title>
        <Link href="/">Back to account</Link>
      </Stack>
    </Container>
  );
}
