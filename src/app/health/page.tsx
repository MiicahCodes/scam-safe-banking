import { Container, Title, Badge, Text, Stack } from "@mantine/core";

interface HealthData {
  status: string;
  database: string;
}

async function getHealth(): Promise<HealthData> {
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
  return res.json();
}

export default async function HealthPage() {
  const data = await getHealth();
  const ok = data.status === "ok";

  return (
    <Container size="xs" pt="xl">
      <Stack>
        <Title order={2}>Health check</Title>
        <Text>
          Database:{" "}
          <Badge color={ok ? "green" : "red"}>{data.database}</Badge>
        </Text>
      </Stack>
    </Container>
  );
}
