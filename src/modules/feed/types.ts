import type { Post } from '@/modules/content';
import type { QuizCard } from '@/modules/vocab-test';

/** One question about a post, with its options already in display order. */
export interface Check {
  prompt: string;
  promptLang: 'fi' | 'en';
  /** For fill-the-gap checks: the sentence with GAP where the word was. */
  sentence?: string;
  options: string[];
  answer: string;
}

/**
 * Everything the feed can show. To add a kind: add it here, give it a view in `FeedCardView`, and
 * place it in `buildCards`. The layouts never look at `kind`, so they need no change.
 */
export type FeedCard =
  | { kind: 'post'; id: string; post: Post }
  | { kind: 'check'; id: string; post: Post; check: Check }
  | { kind: 'review'; id: string; quizCard: QuizCard }
  | { kind: 'finish'; id: string };

/** A word the reader looked up in this batch. */
export interface LookedUpWord {
  word: string;
  meaning: string;
}

/** How cards are laid out: one long scroll, or one card at a time. */
export const LAYOUTS = ['scroll', 'steps'] as const;
export type Layout = (typeof LAYOUTS)[number];
