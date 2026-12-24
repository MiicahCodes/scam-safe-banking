import { describe, it, expect, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/server/db", () => ({
  prisma: {
    $queryRaw: vi.fn().mockResolvedValue([]),
  } as unknown as PrismaClient,
}));

describe("checkHealth", () => {
  it("returns ok when query succeeds", async () => {
    const { prisma } = await import("@/server/db");
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([]);
    const { checkHealth } = await import("@/server/health");
    expect(await checkHealth()).toEqual({
      status: "ok",
      database: "connected",
    });
  });

  it("returns error when query throws", async () => {
    const { prisma } = await import("@/server/db");
    vi.mocked(prisma.$queryRaw).mockRejectedValueOnce(new Error("down"));
    const { checkHealth } = await import("@/server/health");
    expect(await checkHealth()).toEqual({
      status: "error",
      database: "unreachable",
    });
  });
});
