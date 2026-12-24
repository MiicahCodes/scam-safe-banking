/** Reads a CSS height written in px or rem (Mantine writes rem) and returns pixels. */
export function heightInPixels(value: string): number {
  const match = value.match(/([\d.]+)(px|rem)/);
  if (!match) return 0;
  return match[2] === "rem" ? Number(match[1]) * 16 : Number(match[1]);
}
