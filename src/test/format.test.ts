import { describe, it, expect } from "vitest";
import { formatCents, formatDate, formatLongDate, formatWholeDollars } from "../lib/format";

describe("formatDate", () => {
  it("SS-T11.2: formats an ISO timestamp as a short US date", () => {
    expect(formatDate("2026-12-10T12:00:00.000Z")).toBe("Dec 10, 2026");
  });
});

// Money is stored as integer cents and shown in US dollars (UP-24, UP-15, UP-18b).

describe("formatCents", () => {
  it("UP-24: formats the balance with a thousands separator and two decimals", () => {
    expect(formatCents(1_245_000)).toBe("$12,450.00");
  });

  it("UP-24: formats a payment amount", () => {
    expect(formatCents(8_900)).toBe("$89.00");
  });

  it("UP-18b: formats cents under a dollar", () => {
    expect(formatCents(5)).toBe("$0.05");
  });

  it("UP-18b: formats zero", () => {
    expect(formatCents(0)).toBe("$0.00");
  });

  it("UP-18b: keeps a trailing zero on whole-dollar cents", () => {
    expect(formatCents(2_350)).toBe("$23.50");
  });
});

describe("formatWholeDollars", () => {
  it("UP-09a: formats a limit without cents", () => {
    expect(formatWholeDollars(50_000)).toBe("$500");
  });

  it("UP-09a: keeps the thousands separator", () => {
    expect(formatWholeDollars(100_000)).toBe("$1,000");
  });
});

describe("formatLongDate", () => {
  it("CM-11.3: formats an ISO timestamp as a long US date", () => {
    expect(formatLongDate("2026-11-01T12:00:00.000Z")).toBe("November 1, 2026");
  });
  it("CM-11.3: keeps the UTC day for a noon timestamp", () => {
    expect(formatLongDate("2026-12-31T12:00:00.000Z")).toBe("December 31, 2026");
  });
});
