import type { PhoneOutcome } from "../types/messageCheck";

export type { PhoneOutcome };

// Only 10 digits can reach the query, so message text cannot add quotes or SoQL to it.
export function formatForFcc(digits: string): string {
  if (!/^\d{10}$/.test(digits)) throw new Error("Expected exactly 10 digits");
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

// Stub: the real lookup is built in the next task.
export async function checkNumbers(numbers: string[]): Promise<Map<string, PhoneOutcome>> {
  return new Map(numbers.map((number) => [number, "could-not-check" as const]));
}
