import type { Post } from '@/modules/content';
import type { TextItem } from '@/modules/sheet-feed';
import type { LoadFailure, QuizCard, WordQuestion } from '@/modules/vocab-test';

/** Why there are none of the reader's words. `empty`: nothing in the sheet is due. */
export type NoWords = LoadFailure | 'empty';

/** One of the reader's words to practise: a flashcard to grade, or a question with a right answer. */
export type Exercise = { kind: 'flashcard'; quizCard: QuizCard } | { kind: 'question'; question: WordQuestion };

/** The words to practise in the current set. */
export type WordQuiz =
  | { status: 'off' }
  | { status: 'loading' }
  | { status: 'ready'; exercises: Exercise[] }
  | { status: 'none'; reason: NoWords };

/** One question about a text, with its options already in display order. */
export interface Check {
  prompt: string;
  promptLang: 'fi' | 'en';
  /** For fill-the-gap checks: the sentence with GAP where the word was. */
  sentence?: string;
  options: string[];
  answer: string;
}

/** Something to read. It counts as read when the reader says so, never by scrolling past it. */
export type TextCard = { kind: 'post'; id: string; post: Post } | { kind: 'text'; id: string; item: TextItem };

/**
 * Everything the feed can show. To add a kind: add it here, give it a view in `FeedCardView`, and
 * place it in `buildCards` or `buildSheetCards`. The layouts never look at `kind`.
 */
export type FeedCard =
  | TextCard
  /** `source`: id of the question in the sheet, or of the post it is about. */
  | { kind: 'check'; id: string; source: string; about?: string; check: Check }
  | ({ id: string } & Exercise)
  /** Holds the place of an exercise until the words have loaded. */
  | { kind: 'loading'; id: string }
  | { kind: 'notice'; id: string; reason: NoWords }
  | { kind: 'finish'; id: string };

/** A word to look back at when the set is done. */
export interface WordMeaning {
  word: string;
  meaning: string;
  /** Where it was met. */
  sentence?: string;
}
