const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Formats integer cents as US dollars, for example 8900 becomes "$89.00". */
export function formatCents(cents: number): string {
  return USD.format(cents / 100);
}

/** Formats integer cents as whole US dollars, for example 50000 becomes "$500". */
export function formatWholeDollars(cents: number): string {
  // STUB for the failing-test commit: still shows cents.
  return formatCents(cents);
}
