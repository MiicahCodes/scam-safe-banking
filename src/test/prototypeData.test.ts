import { describe, it, expect } from "vitest";
import { KNOWN_PAYEES, RECENT_PAYMENTS, SENT_MESSAGES } from "../lib/prototypeData";

// UP-24 and UP-25: fake data uses US wording and US dates, and recent 2026 dates.

const US_DATE = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}, 2026$/;

describe("prototype data", () => {
  it("UP-24: shows at least three recent payments", () => {
    expect(RECENT_PAYMENTS.length).toBeGreaterThanOrEqual(3);
  });

  it("UP-24: recent payment dates are US format in 2026", () => {
    for (const payment of RECENT_PAYMENTS) {
      expect(payment.date).toMatch(US_DATE);
    }
  });

  it("UP-25: sent message dates are US format in 2026", () => {
    for (const message of SENT_MESSAGES) {
      expect(message.date).toMatch(US_DATE);
    }
  });

  it("UP-25: every reference code uses the HBL-YYYY-NNNN format", () => {
    for (const message of SENT_MESSAGES) {
      expect(message.code).toMatch(/^HBL-\d{4}-\d{4}$/);
    }
  });

  it("UP-25: uses US wording, not 'direct debit'", () => {
    for (const message of SENT_MESSAGES) {
      expect(message.subject.toLowerCase()).not.toContain("direct debit");
    }
  });

  it("UP-24: uses the US 'Dr.' abbreviation for payee names", () => {
    for (const payee of KNOWN_PAYEES) {
      expect(payee.name).not.toMatch(/^Dr [A-Z]/);
    }
  });
});
