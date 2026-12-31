import { isWordIn } from '../vocab-test/questions/words.ts';
import type { AnkiItem } from './types.ts';

const MAX_WORDS = 20;

// "lahja: good, kaula: again", as the app writes it. A word itself can hold a comma.
const GRADED = /(.+?): (?:again|hard|good|easy)(?:, |$)/g;

/**
 * Reads an `anki` row, or null when it isn't one:
 *
 *   anki                   one word that is due
 *   anki 3                 three words that are due
 *   anki: lahja, kaula     these words, due or not
 *
 * `answer` is what was graded so far, so a row left halfway goes on with the words that are left.
 */
export function parseAnki(id: string, answer: string): Pick<AnkiItem, 'words' | 'due' | 'answer'> | null {
  const match = id.match(/^anki(?:\s+(\d+)|\s*:\s*(.+))?$/i);
  if (!match) return null;
  const [, count, list]: (string | undefined)[] = match;
  const graded = [...answer.matchAll(GRADED)].map(([, word]) => word);
  if (!list) {
    return { words: [], due: Math.max(0, Math.min(Number(count ?? 1), MAX_WORDS) - graded.length), answer };
  }
  const words = list.split(/[,;]/).map((word) => word.trim()).filter(Boolean);
  const once = words.filter((word, i) => words.findIndex((other) => isWordIn(other, word)) === i);
  return { words: once.slice(0, MAX_WORDS).filter((word) => !graded.some((cell) => isWordIn(cell, word))), due: 0, answer };
}
