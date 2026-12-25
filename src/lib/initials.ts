function wordsOf(name: string): string[] {
  return name.split(/\s+/).filter((word) => word.length > 0);
}

// Letters only, so a word like "Dr." or "(Rent)" still gives a letter.
function lettersOf(word: string): string {
  return word.replace(/[^\p{L}]/gu, "");
}

/** "Margaret Chen" -> "MC". One word gives one letter. */
export function ownerInitials(name: string): string {
  const words = wordsOf(name);
  if (words.length === 0) return "";
  const first = words[0][0];
  if (words.length === 1) return first.toUpperCase();
  return (first + words[words.length - 1][0]).toUpperCase();
}

/** "Water Board" -> "WB", "Dr. Patel" -> "DP", "Landlord" -> "LA". */
export function payeeTileInitials(name: string): string {
  const words = wordsOf(name)
    .map(lettersOf)
    .filter((letters) => letters.length > 0);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
