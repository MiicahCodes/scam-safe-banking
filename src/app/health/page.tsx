import { Suspense } from "react";
import { Container, Title, Badge, Text, Stack, Loader } from "@mantine/core";
import { io } from "next/cache";
import { checkHealth } from "@/server/health";

async function HealthStatus() {
  // io() suspends during prerendering so the DB query only runs on request,
  // not at build time.
  await io();
  const data = await checkHealth();
  const ok = data.status === "ok";
  return (
    <Text>
      Database:{" "}
      <Badge color={ok ? "green" : "red"}>{data.database}</Badge>
    </Text>
  );
}

export default function HealthPage() {
  return (
    <Container size="xs" pt="xl">
      <Stack>
        <Title order={2}>Health check</Title>
        <Suspense fallback={<Loader size="sm" />}>
          <HealthStatus />
        </Suspense>
      </Stack>
    </Container>
  );
}
