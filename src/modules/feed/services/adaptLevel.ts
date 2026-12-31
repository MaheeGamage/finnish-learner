import type { Level } from '../../content/posts/types.ts';
import { shiftLevel } from './batch.ts';

/** When a finished set counts as too easy or too hard. */
export const ADAPT = {
  /** Fewer answers than this say too little to act on. */
  minAnswers: 3,
  /** Harder when at least this share was right... */
  upAtScore: 0.9,
  /** ...and no more than this many words per post had to be looked up. */
  upMaxLookupsPerPost: 1,
  /** Easier when less than this share was right. */
  downBelowScore: 0.5,
};

export interface SetResult {
  right: number;
  answered: number;
  posts: number;
  lookups: number;
}

/** The level for the next set, judged from this one: checks answered and words looked up. */
export function adaptLevel(level: Level, { right, answered, posts, lookups }: SetResult): Level {
  if (answered < ADAPT.minAnswers) return level;
  const score = right / answered;
  if (score < ADAPT.downBelowScore) return shiftLevel(level, -1) ?? level;
  const easy = score >= ADAPT.upAtScore && lookups <= posts * ADAPT.upMaxLookupsPerPost;
  return (easy && shiftLevel(level, 1)) || level;
}
