import type { WordMeaning } from '../types.ts';

/** One list, with each word only where it comes first. */
export const mergeWords = (...lists: WordMeaning[][]): WordMeaning[] =>
  lists.flat().filter(({ word }, i, all) => all.findIndex((other) => other.word === word) === i);
