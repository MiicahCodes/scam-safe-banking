import { prisma } from "@/server/db";

export interface HealthStatus {
  status: "ok" | "error";
  database: "connected" | "unreachable";
}

export async function checkHealth(): Promise<HealthStatus> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "ok", database: "connected" };
  } catch {
    return { status: "error", database: "unreachable" };
  }
}
