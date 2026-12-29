import type { Post } from '@/modules/content';
import type { LoadFailure, WordQuestion } from '@/modules/vocab-test';

/** Why there are no questions about the reader's words. `empty`: nothing in the sheet is due. */
export type NoQuestions = LoadFailure | 'empty';

/** The questions for the current set of posts. */
export type WordQuiz =
  | { status: 'off' | 'loading' }
  | { status: 'ready'; questions: WordQuestion[] }
  | { status: 'none'; reason: NoQuestions };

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
  /** About a word from the reader's sheet. Null while the words are still loading. */
  | { kind: 'question'; id: string; postId: string; question: WordQuestion | null }
  | { kind: 'notice'; id: string; reason: NoQuestions }
  | { kind: 'finish'; id: string };

/** A word to look back at when the set is done. */
export interface WordMeaning {
  word: string;
  meaning: string;
}
