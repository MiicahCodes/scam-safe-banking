import type { PhoneOutcome } from "../types/messageCheck";
import { cacheKey, getAny, getFresh, putBestEffort } from "./apiCache";
import { EXTERNAL_CALL_TIMEOUT_MS, fetchWithTimeout } from "./http";
export type { PhoneOutcome };

const ENDPOINT = "https://opendata.fcc.gov/resource/3xyp-aqkj.json";

// Only 10 digits can reach the query, so message text cannot add quotes or SoQL to it.
export function formatForFcc(digits: string): string {
  if (!/^\d{10}$/.test(digits)) throw new Error("Expected exactly 10 digits");
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function isOutcome(value: string | null): value is PhoneOutcome {
  return value === "reported" || value === "not-found" || value === "could-not-check";
}

function lookupUrl(digits: string): string {
  const formatted = formatForFcc(digits);
  const params = new URLSearchParams({
    $select: "count(*)",
    $where: `caller_id_number='${formatted}' OR advertiser_business_phone_number='${formatted}'`,
  });
  return `${ENDPOINT}?${params.toString()}`;
}

async function fetchCount(digits: string): Promise<number> {
  const response = await fetchWithTimeout(lookupUrl(digits), { method: "GET" }, EXTERNAL_CALL_TIMEOUT_MS);
  if (!response.ok) throw new Error("FCC returned an error status");
  const data: unknown = await response.json();
  const count = Number((data as Array<{ count?: unknown }> | null)?.[0]?.count);
  if (!Number.isInteger(count) || count < 0) throw new Error("FCC returned an unreadable count");
  return count;
}

async function lookUpNumber(digits: string): Promise<PhoneOutcome> {
  let outcome: PhoneOutcome;
  try {
    outcome = (await fetchCount(digits)) > 0 ? "reported" : "not-found";
  } catch (error) {
    // Only a fixed label and the error name: the error text could carry the number.
    console.warn("FCC check failed", error instanceof Error ? error.name : "UnknownError");
    const cached = await getAny(cacheKey("phone", digits));
    return isOutcome(cached) ? cached : "could-not-check";
  }
  await putBestEffort(cacheKey("phone", digits), "phone", outcome);
  return outcome;
}

export async function checkNumbers(numbers: string[]): Promise<Map<string, PhoneOutcome>> {
  const outcomes = new Map<string, PhoneOutcome>();
  const uncached: string[] = [];
  for (const digits of numbers) {
    if (!/^\d{10}$/.test(digits)) continue;
    const fresh = await getFresh(cacheKey("phone", digits));
    if (isOutcome(fresh)) outcomes.set(digits, fresh);
    else if (!uncached.includes(digits)) uncached.push(digits);
  }
  const results = await Promise.all(uncached.map((digits) => lookUpNumber(digits)));
  uncached.forEach((digits, index) => outcomes.set(digits, results[index]));
  return outcomes;
}
