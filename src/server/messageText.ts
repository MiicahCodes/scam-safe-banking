export const MAX_LINKS = 10;
export const MAX_PHONE_NUMBERS = 3;

const LINK_PATTERN = /https?:\/\/\S+/gi;
// Trailing punctuation belongs to the sentence around the link, not to the link.
const TRAILING_PUNCTUATION = /[.,;:!?)"']+$/;
// One pattern for (555) 555-0100, 555-555-0100, 555.555.0100, 1-800-555-0100, +1 555 555 0100.
const PHONE_PATTERN = /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;

function uniqueFirst(items: string[], max: number): string[] {
  return Array.from(new Set(items)).slice(0, max);
}

export function findLinks(text: string): string[] {
  const matches = text.match(LINK_PATTERN) ?? [];
  const links = matches.map((match) => match.replace(TRAILING_PUNCTUATION, ""));
  return uniqueFirst(links, MAX_LINKS);
}

export function findPhoneNumbers(text: string): string[] {
  const matches = text.match(PHONE_PATTERN) ?? [];
  const numbers = matches.map((match) => {
    const digits = match.replace(/\D/g, "");
    return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  });
  return uniqueFirst(
    numbers.filter((digits) => digits.length === 10),
    MAX_PHONE_NUMBERS,
  );
}
