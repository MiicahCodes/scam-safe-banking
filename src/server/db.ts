import { PrismaClient } from "@prisma/client";
// Importing env validates DATABASE_URL at startup before the client is created.
import "@/server/env";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
