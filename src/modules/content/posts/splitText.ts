import { MAX_POST_WORDS } from './types.ts';

export const countWords = (text: string): number => text.match(/[\p{L}\p{N}]\S*/gu)?.length ?? 0;

// Sentence ends: . ! ? (with any closing quote) before a space. A digit before the dot is an
// ordinal or a date ("6. joulukuuta"), not an end.
const SENTENCE_BREAK = /(?<=[^\d\s][.!?][”"’)]*)[ \t]+/;

/** The sentences of a text. A line break always ends one. */
export const splitSentences = (text: string): string[] =>
  text.split('\n').flatMap((line) => line.trim().split(SENTENCE_BREAK)).filter(Boolean);

/** A line that is all in brackets, like a translator's note. It only makes sense whole. */
const IN_BRACKETS = /^\(.*\)$/;

/**
 * Cuts a long text into parts of at most `maxWords`, only between sentences or lines and never
 * inside one. A single longer sentence, or a line in brackets, stays whole. Line breaks are kept, so dialogue still reads
 * as dialogue. A blank line marks a new section, which starts a new part once the current one is at
 * least half full: better a shorter part than one that runs into the next story.
 */
export function splitText(text: string, maxWords: number = MAX_POST_WORDS): string[] {
  const pieces = text.split(/\n\s*\n/).flatMap((section) =>
    section
      .split('\n')
      .filter((line) => countWords(line) > 0)
      .flatMap((line, l) =>
        (IN_BRACKETS.test(line.trim()) ? [line.trim()] : splitSentences(line)).map((sentence, s) => ({
          sentence,
          glue: s > 0 ? ' ' : '\n',
          startsSection: l === 0 && s === 0,
        })),
      ),
  );

  const parts: string[] = [];
  let part = '';
  for (const { sentence, glue, startsSection } of pieces) {
    const joined = part ? part + glue + sentence : sentence;
    const breakHere = startsSection && countWords(part) >= maxWords / 2;
    if (part && (breakHere || countWords(joined) > maxWords)) {
      parts.push(part);
      part = sentence;
    } else {
      part = joined;
    }
  }
  if (part) parts.push(part);
  return parts;
}
