// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { findReportedDemoNumber } from "@/server/reportedNumber";
import { useTestDatabase } from "./db";

// Optional: talks to the real FCC data. Never part of the normal suite. The number is
// never printed, logged, or put in an assertion message.
describe.skipIf(process.env.RUN_LIVE_CHECKS !== "true")("CM-16.4: live check", () => {
  let prisma: PrismaClient;
  let route: typeof import("@/app/api/message-checks/route");

  beforeAll(async () => {
    useTestDatabase();
    ({ prisma } = await import("@/server/db"));
    route = await import("@/app/api/message-checks/route");
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("CM-16.4: reports a real reported number and stores no copy of it", async () => {
    const number = await findReportedDemoNumber();
    expect(number !== null, "the helper found a number").toBe(true);
    const formatted = number as string;
    const digits = formatted.replace(/\D/g, "");

    const response = await route.POST(
      new Request("http://localhost/api/message-checks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: `Zebra-quartz-77 is a made-up sentence. Please call ${formatted} today.`,
        }),
      }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { check: { phoneVerdict: string } };
    expect(body.check.phoneVerdict).toBe("reported");

    const tables = await Promise.all([
      prisma.healthCheck.findMany(),
      prisma.account.findMany(),
      prisma.payee.findMany(),
      prisma.payment.findMany(),
      prisma.sentMessage.findMany(),
      prisma.messageCheck.findMany(),
      prisma.apiCache.findMany(),
    ]);
    const dump = JSON.stringify(tables);
    expect(dump.includes(formatted), "a table holds the formatted number").toBe(false);
    expect(dump.includes(digits), "a table holds the digit form of the number").toBe(false);
  }, 20_000);
});
