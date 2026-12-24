// Hardcoded in-memory data for the UI prototype.
// No database, no API calls, no env vars required (UP-23).
// All monetary values are stored as integer cents.

export interface KnownPayee {
  id: string;
  name: string;
}

export interface RecentPayment {
  payee: string;
  date: string;
  amountCents: number;
}

export interface SentMessage {
  /** Format: HBL-YYYY-NNNN */
  code: string;
  subject: string;
  date: string;
}

/** Margaret's available balance in cents ($12,450.00). */
export const AVAILABLE_BALANCE_CENTS = 1_245_000;

/** Payees Margaret has paid before. "Someone new" is handled in the UI, not here. */
export const KNOWN_PAYEES: KnownPayee[] = [
  { id: "water-board", name: "Water Board" },
  { id: "dr-patel", name: "Dr. Patel" },
  { id: "corner-deli", name: "Corner Deli" },
];

/** Three recent payments shown on the Dashboard (UP-24). All in 2026. */
export const RECENT_PAYMENTS: RecentPayment[] = [
  { payee: "Water Board", date: "Dec 10, 2026", amountCents: 8_900 },
  { payee: "Dr. Patel", date: "Dec 5, 2026", amountCents: 15_000 },
  { payee: "Corner Deli", date: "Dec 1, 2026", amountCents: 2_350 },
];

/**
 * Messages Harborlight actually sent to Margaret (UP-25).
 * Codes use the format HBL-YYYY-NNNN.
 * HBL-2026-0892 — real message: used to demonstrate "We sent this."
 * HBL-2026-9999 — not in this list: used to demonstrate "We have no record."
 */
export const SENT_MESSAGES: SentMessage[] = [
  {
    code: "HBL-2026-0892",
    subject: "Your statement is ready",
    date: "November 1, 2026",
  },
  {
    code: "HBL-2026-0901",
    subject: "Your automatic payment was processed",
    date: "November 15, 2026",
  },
];

/**
 * A URL seeded as "dangerous" for prototype message-check demos.
 * This stands in for a real Google Safe Browsing hit.
 */
export const SEEDED_BAD_URL = "http://harborlight-secure.phishingsite.example/verify";
