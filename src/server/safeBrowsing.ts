import type { LinkOutcome } from "../types/messageCheck";
import { cacheKey, getAny, getFresh, putBestEffort } from "./apiCache";
import { env } from "./env";
import { EXTERNAL_CALL_TIMEOUT_MS, fetchWithTimeout } from "./http";

export type { LinkOutcome };

const ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find";

function isOutcome(value: string | null): value is LinkOutcome {
  return value === "flagged" || value === "not-flagged" || value === "could-not-check";
}

function requestBody(links: string[]) {
  return {
    client: { clientId: "harborlight-demo", clientVersion: "1.0" },
    threatInfo: {
      threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
      platformTypes: ["ANY_PLATFORM"],
      threatEntryTypes: ["URL"],
      threatEntries: links.map((url) => ({ url })),
    },
  };
}

async function fetchFlaggedLinks(links: string[], apiKey: string): Promise<Set<string>> {
  const response = await fetchWithTimeout(
    ENDPOINT,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(requestBody(links)),
    },
    EXTERNAL_CALL_TIMEOUT_MS,
  );
  if (!response.ok) throw new Error("Safe Browsing returned an error status");
  const data: unknown = await response.json();
  const matches = (data as { matches?: Array<{ threat?: { url?: unknown } }> } | null)?.matches;
  const flagged = new Set<string>();
  for (const match of Array.isArray(matches) ? matches : []) {
    if (typeof match?.threat?.url === "string") flagged.add(match.threat.url);
  }
  return flagged;
}

async function fallbackOutcome(link: string): Promise<LinkOutcome> {
  const cached = await getAny(cacheKey("link", link));
  return isOutcome(cached) ? cached : "could-not-check";
}

export async function checkLinks(links: string[]): Promise<Map<string, LinkOutcome>> {
  const outcomes = new Map<string, LinkOutcome>();
  const uncached: string[] = [];
  for (const link of links) {
    const fresh = await getFresh(cacheKey("link", link));
    if (isOutcome(fresh)) outcomes.set(link, fresh);
    else if (!uncached.includes(link)) uncached.push(link);
  }
  if (uncached.length === 0) return outcomes;

  const apiKey = env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) {
    for (const link of uncached) outcomes.set(link, "could-not-check");
    return outcomes;
  }

  let flagged: Set<string>;
  try {
    flagged = await fetchFlaggedLinks(uncached, apiKey);
  } catch (error) {
    // Only a fixed label and the error name: the error text could carry a link or the key.
    console.warn("Safe Browsing check failed", error instanceof Error ? error.name : "UnknownError");
    for (const link of uncached) outcomes.set(link, await fallbackOutcome(link));
    return outcomes;
  }
  for (const link of uncached) {
    const outcome: LinkOutcome = flagged.has(link) ? "flagged" : "not-flagged";
    outcomes.set(link, outcome);
    await putBestEffort(cacheKey("link", link), "link", outcome);
  }
  return outcomes;
}
