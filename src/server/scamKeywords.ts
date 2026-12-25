/** Words scammers favor. The one list the pause rule and the message check both read. */
export const SCAM_KEYWORDS = ["gift card", "crypto", "bitcoin", "urgent", "emergency", "itunes"];

/** The words from SCAM_KEYWORDS found in the text, ignoring letter case. */
export function findScamKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  return SCAM_KEYWORDS.filter((word) => lower.includes(word));
}
