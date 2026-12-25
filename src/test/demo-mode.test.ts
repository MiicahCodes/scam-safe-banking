// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { useTestDatabase } from "./db";
// SS-15.1 to SS-15.4: Reset demo is behind the DEMO_MODE flag, read only through env.ts.
async function loadEnv() {
  vi.resetModules();
  return (await import("@/server/env")).env;
}
async function loadServer(flag: string | undefined) {
  if (flag === undefined) vi.stubEnv("DEMO_MODE", "");
  else vi.stubEnv("DEMO_MODE", flag);
  vi.resetModules();
  const { prisma } = await import("@/server/db");
  const route = await import("@/app/api/demo/reset/route");
  const { resetDemoData } = await import("@/server/seed");
  const { getAccountSummary } = await import("@/server/account");
  return { prisma: prisma as PrismaClient, route, resetDemoData, getAccountSummary };
}
beforeAll(() => {
  useTestDatabase();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});
describe("DEMO_MODE in env.ts", () => {
  it.each([
    ["true", true],
    ["TRUE", false],
    ["True", false],
    ["1", false],
    ["yes", false],
    ["false", false],
    [" true", false],
    ["", false],
  ])("SS-15.1: DEMO_MODE=%j gives %s", async (value, expected) => {
    vi.stubEnv("DEMO_MODE", value);
    expect((await loadEnv()).DEMO_MODE).toBe(expected);
  });
  it("SS-15.1: DEMO_MODE is off when the variable is not set", async () => {
    vi.stubEnv("DEMO_MODE", undefined as unknown as string);
    expect((await loadEnv()).DEMO_MODE).toBe(false);
  });
});
describe("reset route and demo mode", () => {
  let server: Awaited<ReturnType<typeof loadServer>> | undefined;
  afterEach(async () => {
    await server?.prisma.$disconnect();
    server = undefined;
  });
  it("SS-15.2: with demo mode off the route answers 403 demo-mode-off and changes no data", async () => {
    server = await loadServer("false");
    await server.resetDemoData(server.prisma);
    await server.prisma.account.update({ where: { id: "margaret" }, data: { balanceCents: 5 } });
    const paymentsBefore = await server.prisma.payment.count();
    const res = await server.route.POST();
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({
      error: { code: "demo-mode-off", message: "Reset isn't available here." },
    });
    const account = await server.prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(5);
    expect(await server.prisma.payment.count()).toBe(paymentsBefore);
  });
  it("SS-15.2: with the variable unset the route also answers 403", async () => {
    server = await loadServer(undefined);
    const res = await server.route.POST();
    expect(res.status).toBe(403);
  });
  it("SS-15.3: with demo mode on the route resets the data", async () => {
    server = await loadServer("true");
    await server.prisma.account.update({ where: { id: "margaret" }, data: { balanceCents: 5 } });
    const res = await server.route.POST();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ reset: true });
    const account = await server.prisma.account.findUniqueOrThrow({ where: { id: "margaret" } });
    expect(account.balanceCents).toBe(1_245_000);
  });
  it("SS-15.4: the account summary reports demoMode as a boolean that follows the flag", async () => {
    server = await loadServer("true");
    await server.resetDemoData(server.prisma);
    expect((await server.getAccountSummary()).demoMode).toBe(true);
    await server.prisma.$disconnect();
    server = await loadServer("false");
    expect((await server.getAccountSummary()).demoMode).toBe(false);
  });
});
