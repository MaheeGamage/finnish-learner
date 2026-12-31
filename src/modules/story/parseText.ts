// How a text in the sheet is written. Plain text is enough. Two things are special:
//
//   = tuo: brings            what a word or phrase means in this text
//   (He is hiding.)          a paragraph in brackets: a note in English, for what is too hard in Finnish

export interface Meaning {
  /** A word or phrase, as it stands in the text. */
  phrase: string;
  meaning: string;
}

function parseMeaning(line: string): Meaning | null {
  const at = line.indexOf(':');
  const phrase = line.slice(0, at).trim();
  const meaning = line.slice(at + 1).trim();
  return at > 0 && phrase && meaning ? { phrase, meaning } : null;
}

/** Reads a text. A badly written meaning is left out, and the text still shows. */
export function parseText(raw: string): { text: string; meanings: Meaning[] } {
  const lines = raw.split(/\r?\n/);
  const isMeaning = (line: string) => line.trim().startsWith('=');
  return {
    text: lines.filter((line) => !isMeaning(line)).join('\n').trim(),
    meanings: lines.filter(isMeaning).flatMap((line) => parseMeaning(line.trim().slice(1)) ?? []),
  };
}

/** True for a paragraph that is a note in English. */
export const isNote = (paragraph: string): boolean => /^\(.*\)$/.test(paragraph.trim());

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** What `word` means in this `sentence`, if the writer said so. Prefers the longest phrase. */
export function meaningIn(meanings: Meaning[], word: string, sentence: string): Meaning | null {
  const [target] = wordsOf(word);
  const context = ` ${wordsOf(sentence).join(' ')} `;
  return (
    meanings
      .filter(({ phrase }) => wordsOf(phrase).includes(target) && context.includes(` ${wordsOf(phrase).join(' ')} `))
      .sort((a, b) => b.phrase.length - a.phrase.length)[0] ?? null
  );
}
