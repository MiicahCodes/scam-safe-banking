import { createHash } from "node:crypto";
import { prisma } from "@/server/db";

export type CacheKind = "link" | "phone";

export const CACHE_TTL_MS = 3_600_000;

// Hashed so the table never holds the link or phone number Margaret entered.
export function cacheKey(kind: CacheKind, value: string): string {
  return createHash("sha256").update(`${kind}:${value}`).digest("hex");
}

export async function getFresh(key: string): Promise<string | null> {
  const row = await prisma.apiCache.findUnique({ where: { key } });
  if (!row) return null;
  return Date.now() - row.checkedAt.getTime() <= CACHE_TTL_MS ? row.verdict : null;
}

// Used when the upstream API is down: a stale verdict beats failing the request.
export async function getAny(key: string): Promise<string | null> {
  const row = await prisma.apiCache.findUnique({ where: { key } });
  return row ? row.verdict : null;
}

export async function put(key: string, kind: CacheKind, verdict: string): Promise<void> {
  // checkedAt is set explicitly (not by the DB default) so tests with a fake clock work.
  const checkedAt = new Date();
  await prisma.apiCache.upsert({
    where: { key },
    create: { key, kind, verdict, checkedAt },
    update: { verdict, checkedAt },
  });
}

// The service's verdict is final; a failed write must never change it or fail the check.
export async function putBestEffort(key: string, kind: CacheKind, verdict: string): Promise<void> {
  try {
    await put(key, kind, verdict);
  } catch (error) {
    // Only a fixed label and the error name: the error text could carry a link, number or key.
    console.warn("Cache write failed", error instanceof Error ? error.name : "UnknownError");
  }
}
