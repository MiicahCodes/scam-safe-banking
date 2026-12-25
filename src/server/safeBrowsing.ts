import type { LinkOutcome } from "../types/messageCheck";

export type { LinkOutcome };

// Stub: the real client is added in the next task.
export async function checkLinks(links: string[]): Promise<Map<string, LinkOutcome>> {
  return new Map(links.map((link) => [link, "could-not-check" as const]));
}
