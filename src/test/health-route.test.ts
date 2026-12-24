import { describe, it, expect, vi, beforeEach } from "vitest";

describe("GET /api/health", () => {
  beforeEach(() => vi.resetModules());

  it("returns 200 when database is reachable", async () => {
    vi.doMock("@/server/health", () => ({
      checkHealth: vi.fn().mockResolvedValue({
        status: "ok",
        database: "connected",
      }),
    }));
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", database: "connected" });
  });

  it("returns 503 when database is unreachable", async () => {
    vi.doMock("@/server/health", () => ({
      checkHealth: vi.fn().mockResolvedValue({
        status: "error",
        database: "unreachable",
      }),
    }));
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      status: "error",
      database: "unreachable",
    });
  });
});
