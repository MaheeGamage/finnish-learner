import type { Grade } from '../types';
import type { WordQuestion } from './types.ts';
import { alternatives, isOneLetterOff } from './words.ts';

/** `close` is a typed answer with a small spelling slip. */
export type Outcome = 'right' | 'close' | 'wrong';

/** What each outcome counts as on the Test page's scale, so both share one schedule per word. */
export const OUTCOME_GRADE: Record<Outcome, Grade> = { right: 'good', close: 'hard', wrong: 'again' };

/** In shorter words one letter is usually another word: tuli is fire, tuuli is wind. */
const MIN_LENGTH_FOR_SLIP = 5;

const withoutDots = (text: string): string => text.replace(/[äå]/g, 'a').replace(/ö/g, 'o');

export function judgeAnswer({ kind, answer }: WordQuestion, given: string): Outcome {
  if (kind !== 'type') return given === answer ? 'right' : 'wrong';

  const [typed] = alternatives(given);
  if (!typed) return 'wrong';
  const accepted = alternatives(answer);
  if (accepted.includes(typed)) return 'right';
  const slipped = accepted.some(
    (word) =>
      withoutDots(word) === withoutDots(typed) || (word.length >= MIN_LENGTH_FOR_SLIP && isOneLetterOff(word, typed)),
  );
  return slipped ? 'close' : 'wrong';
}
