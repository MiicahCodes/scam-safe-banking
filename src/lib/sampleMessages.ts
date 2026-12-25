import { BANK_PHONE_NUMBER } from "./bank";

/** A ready-made message the reviewer can check with one click. */
export type SampleMessage = {
  id: string;
  /** The button text. */
  label: string;
  /** The reference code, or "" when the message has none. */
  code: string;
  text: string;
};

// Addresses end in .example and numbers are in 555-01xx so nothing real is reached.
// The one exception is Google's published Safe Browsing test page.
export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: "real",
    label: "Try a real Harborlight message",
    code: "HBL-2026-0892",
    text: `Harborlight Bank: Your statement is ready. View it at https://www.harborlight.example/statements or call us on ${BANK_PHONE_NUMBER}.`,
  },
  {
    id: "dangerous-link",
    label: "Try a fake message with a dangerous link",
    code: "HBL-2026-9999",
    text: "Harborlight Bank: Your account is locked, verify now at http://testsafebrowsing.appspot.com/s/malware.html or call 1-800-555-0142.",
  },
  {
    id: "gift-cards",
    label: "Try a fake message asking for gift cards",
    code: "",
    text: "Harborlight Bank: You are owed a refund. Pay the fee with gift cards at https://claim-your-refund.example/pay or call 1-800-555-0173.",
  },
];
