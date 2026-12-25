export type CacheKind = "link" | "phone";

export const CACHE_TTL_MS = 3_600_000;

// Stub: replaced in the code step (CM-T5.2).
export function cacheKey(kind: CacheKind, value: string): string {
  void kind;
  void value;
  return "";
}

// Stub: replaced in the code step (CM-T5.2).
export async function getFresh(key: string): Promise<string | null> {
  void key;
  return null;
}

// Stub: replaced in the code step (CM-T5.2).
export async function getAny(key: string): Promise<string | null> {
  void key;
  return null;
}

// Stub: replaced in the code step (CM-T5.2).
export async function put(key: string, kind: CacheKind, verdict: string): Promise<void> {
  void key;
  void kind;
  void verdict;
}
