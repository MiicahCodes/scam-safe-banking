const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const USD_WHOLE = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Formats integer cents as US dollars, for example 8900 becomes "$89.00". */
export function formatCents(cents: number): string {
  return USD.format(cents / 100);
}

// Seed timestamps are noon UTC, so pinning the zone keeps the day the same for every viewer.
const DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Formats an ISO timestamp as a short date, for example "Dec 10, 2026". */
export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

/** Formats integer cents as whole US dollars, for example 50000 becomes "$500". */
export function formatWholeDollars(cents: number): string {
  return USD_WHOLE.format(cents / 100);
}

const LONG_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Formats an ISO timestamp as a long date, for example "November 1, 2026". */
export function formatLongDate(iso: string): string {
  return LONG_DATE.format(new Date(iso));
}
