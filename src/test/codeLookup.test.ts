// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { lookupCode } from "@/server/codeLookup";
import { useTestDatabase } from "./db";

let prisma: PrismaClient;
let resetDemoData: (client: PrismaClient) => Promise<void>;

beforeAll(async () => {
  useTestDatabase();
  ({ prisma } = await import("@/server/db"));
  ({ resetDemoData } = await import("@/server/seed"));
});

beforeEach(async () => {
  await resetDemoData(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("lookupCode", () => {
  it.each([
    "HBL-2026-0892",
    "hbl-2026-0892",
    "Hbl-2026-0892",
    "  HBL-2026-0892",
    "HBL-2026-0892  ",
    "  hbl-2026-0892  ",
  ])("CM-2.1: returns sent with the subject and sent time for %j", async (code) => {
    const stored = await prisma.sentMessage.findUniqueOrThrow({
      where: { code: "HBL-2026-0892" },
    });
    const result = await lookupCode(code);
    expect(result).toEqual({
      codeVerdict: "sent",
      sentMessageId: stored.id,
      subject: "Your statement is ready",
      sentAt: stored.sentAt.toISOString(),
    });
  });

  it("CM-2.1: finds the second logged message too", async () => {
    const result = await lookupCode("hbl-2026-0901");
    expect(result).toMatchObject({
      codeVerdict: "sent",
      subject: "Your automatic payment was processed",
    });
  });

  it.each(["HBL-2026-9999", "not a code", "HBL-2026-089"])(
    "CM-2.2: returns no-record for the unknown code %j",
    async (code) => {
      expect(await lookupCode(code)).toEqual({ codeVerdict: "no-record" });
    },
  );

  it.each([undefined, "", "   ", "\t\n"])(
    "CM-2.3: returns no-code for the missing or blank code %j",
    async (code) => {
      expect(await lookupCode(code)).toEqual({ codeVerdict: "no-code" });
    },
  );
});
