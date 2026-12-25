import type { HoldReason as DbHoldReason } from "@prisma/client";
import type { HoldKind } from "@/types/payment";

// The database enum uses underscores and the app uses hyphens, so every
// conversion goes through these two functions.
export function toDbHoldReason(reason: HoldKind | null): DbHoldReason | null {
  if (reason === null) return null;
  return reason === "suspicious-message" ? "suspicious_message" : "questions";
}

export function fromDbHoldReason(reason: DbHoldReason | null): HoldKind | null {
  if (reason === null) return null;
  return reason === "suspicious_message" ? "suspicious-message" : "questions";
}
