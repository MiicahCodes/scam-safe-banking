import type { MessageCheckResult } from "@/types/messageCheck";
import type { HoldKind } from "@/types/payment";

export interface PaymentView {
  id: string;
  payee: string;
  amountCents: number;
  memo: string;
  isNewPayee: boolean;
  status: "paused" | "held" | "sent" | "cancelled";
  holdReason: HoldKind | null;
  messageCheck: MessageCheckResult | null;
}

export interface RecentPayment {
  id: string;
  payee: string;
  amountCents: number;
  createdAt: string;
  status: "sent" | "held";
}

export interface AccountSummary {
  ownerName: string;
  balanceCents: number;
  payees: { id: string; name: string }[];
  recentPayments: RecentPayment[];
  demoMode: boolean;
}

export interface CreatePaymentBody {
  /** Exactly one of payeeId and newPayeeName is given. */
  payeeId?: string;
  newPayeeName?: string;
  amountCents: number;
  memo: string;
}

export interface ErrorResponse {
  error: { code: string; message: string };
}
