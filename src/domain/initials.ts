/**
 * Two letters for an avatar: the first letter of the first two words of a name.
 * Works for Arabic (no case, diacritics stripped) and Latin ("Sara Mahmoud" → "SM").
 */
export function initials(name: string): string {
  const words = name
    .normalize("NFKD")
    .replace(/[ً-ٰٟ]/g, "") // Arabic diacritics (tashkeel)
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const letters = words.slice(0, 2).map((w) => Array.from(w)[0]);
  return letters.join("").toUpperCase();
}
