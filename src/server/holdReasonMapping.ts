import type { HoldReason as DbHoldReason } from "@prisma/client";
import type { HoldKind } from "@/types/payment";

// Stub: the real mapping arrives in task 16.2.
export function toDbHoldReason(reason: HoldKind | null): DbHoldReason | null {
  void reason;
  return null;
}

export function fromDbHoldReason(reason: DbHoldReason | null): HoldKind | null {
  void reason;
  return null;
}
