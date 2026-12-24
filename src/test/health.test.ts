import { describe, it, expect, vi, beforeEach } from "vitest";

describe("GET /api/health", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("returns ok when database is reachable", async () => {
    vi.doMock("@/server/db", () => ({
      prisma: { $queryRaw: vi.fn().mockResolvedValue([]) },
    }));
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    const body = await res.json();
    expect(body).toEqual({ status: "ok", database: "connected" });
  });

  it("returns 503 when database is unreachable", async () => {
    vi.doMock("@/server/db", () => ({
      prisma: { $queryRaw: vi.fn().mockRejectedValue(new Error("down")) },
    }));
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toEqual({ status: "error", database: "unreachable" });
  });
});
