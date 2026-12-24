const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Formats integer cents as US dollars, for example 8900 becomes "$89.00". */
export function formatCents(cents: number): string {
  return USD.format(cents / 100);
}
