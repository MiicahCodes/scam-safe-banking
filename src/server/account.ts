import type { AccountSummary } from "@/types/api";

// Stub for the test step: the real query is added in the code step.
export async function getAccountSummary(): Promise<AccountSummary> {
  return { balanceCents: 0, payees: [], recentPayments: [] };
}
