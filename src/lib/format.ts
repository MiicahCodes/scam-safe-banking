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

/** Stub: the real version is added in the code step. */
export function formatDate(iso: string): string {
  return iso;
}

/** Formats integer cents as whole US dollars, for example 50000 becomes "$500". */
export function formatWholeDollars(cents: number): string {
  return USD_WHOLE.format(cents / 100);
}
