import { PrismaClient } from "@prisma/client";
import { resetDemoData } from "../src/server/seed.ts";

const client = new PrismaClient();

try {
  await resetDemoData(client);
  console.log("Demo data reset.");
} finally {
  await client.$disconnect();
}
