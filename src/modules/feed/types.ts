import type { Post } from '@/modules/content';
import type { Meaning } from '@/modules/story';
import type { LoadFailure, WordQuestion } from '@/modules/vocab-test';

/** Why there are no questions about the reader's words. `empty`: nothing in the sheet is due. */
export type NoQuestions = LoadFailure | 'empty';

/** The questions for the current set of cards. */
export type WordQuiz =
  | { status: 'off' | 'loading' }
  | { status: 'ready'; questions: WordQuestion[] }
  | { status: 'none'; reason: NoQuestions };

/** One question about a text, with its options already in display order. */
export interface Check {
  prompt: string;
  promptLang: 'fi' | 'en';
  /** For fill-the-gap checks: the sentence with GAP where the word was. */
  sentence?: string;
  options: string[];
  answer: string;
}

/** A piece of a story part, short enough for one card. */
export interface StoryPiece {
  id: string;
  /** Name of the story, or of the part when the story has none. */
  author: string;
  /** Like "2 of 6". */
  badge: string;
  text: string;
  meanings: Meaning[];
}

/**
 * Everything the feed can show. To add a kind: add it here, give it a view in `FeedCardView`, and
 * place it in `buildCards` or `buildPartCards`. The layouts never look at `kind`.
 */
export type FeedCard =
  | { kind: 'post'; id: string; post: Post }
  | { kind: 'story'; id: string; piece: StoryPiece }
  /** `postId` is the post it is about, if it is about one. */
  | { kind: 'check'; id: string; postId?: string; about: string; check: Check }
  /** About a word from the reader's sheet. Null while the words are still loading. */
  | { kind: 'question'; id: string; postId?: string; question: WordQuestion | null }
  | { kind: 'notice'; id: string; reason: NoQuestions }
  | { kind: 'finish'; id: string };

/** A word to look back at when the set is done. */
export interface WordMeaning {
  word: string;
  meaning: string;
  /** Where it was met. */
  sentence?: string;
}
