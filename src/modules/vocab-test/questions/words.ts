// Comparing words the way they are written in people's sheets: "house, home", "talo (iso)", "to read".

const normalize = (text: string): string =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[.!?…"”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Each alternative in a cell: "house, home / building" → house, home, building. */
export const alternatives = (text: string): string[] => text.split(/[,;/]/).map(normalize).filter(Boolean);

/** True when `word` is what a cell says, or one of its alternatives. */
export const isWordIn = (cell: string, word: string): boolean =>
  normalize(cell) === normalize(word) || alternatives(cell).includes(normalize(word));

const withoutArticle = (text: string): string => text.replace(/^(to|the|an?) /, '');

/** True when two cells have an alternative in common, so one could pass as an answer for the other. */
export function overlap(a: string, b: string): boolean {
  const seen = new Set(alternatives(a).map(withoutArticle));
  return alternatives(b).some((alternative) => seen.has(withoutArticle(alternative)));
}

/** Matches the whole word or phrase, whatever its case, and never part of a longer word. */
export function wholeWord(word: string): RegExp {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}-])${escaped}(?![\\p{L}\\p{N}-])`, 'giu');
}

/** True when `a` becomes `b` by adding, dropping or changing one letter. */
export function isOneLetterOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  const rest = shorter.length === longer.length ? start + 1 : start;
  return shorter.slice(rest) === longer.slice(start + 1);
}
