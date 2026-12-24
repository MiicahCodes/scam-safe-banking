/**
 * Harborlight's phone number. 555-01xx numbers are reserved for fiction, so this is safe to show.
 * Screens import it from here; do not type the number anywhere else.
 */
export const BANK_PHONE_NUMBER = "1-800-555-0199";

/** The same number as a link that dials it on a phone. */
export const BANK_PHONE_HREF = `tel:${BANK_PHONE_NUMBER.replace(/\D/g, "")}`;
