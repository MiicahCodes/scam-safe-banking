const ALLOWED_NAMES = new Set(["Harborlight", "FCC", "Google", "Safe", "Browsing"]);

/** True when the first letter is a capital and no other word starts with one, except for names. */
export function isSentenceCase(label: string): boolean {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  const first = words[0][0];
  if (first !== first.toUpperCase() || first === first.toLowerCase()) return false;
  const letters = label.replace(/[^A-Za-z]/g, "");
  if (letters.length > 1 && letters === letters.toUpperCase() && !ALLOWED_NAMES.has(label.trim())) return false;
  return words.slice(1).every((word) => {
    const bare = word.replace(/^[^A-Za-z]+/, "").replace(/[’']s?$/, "").replace(/[^A-Za-z]+$/, "");
    if (!bare) return true;
    const startsUpper = bare[0] !== bare[0].toLowerCase();
    return !startsUpper || ALLOWED_NAMES.has(bare);
  });
}
