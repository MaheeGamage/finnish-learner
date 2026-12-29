import type { KnowledgeItem } from '../types';

/**
 * The ways to ask about one word:
 * - `meaning`: Finnish shown, choose the translation
 * - `word`: translation shown, choose the Finnish
 * - `gap`: a real sentence with the word missing, choose the Finnish
 * - `type`: translation shown, write the Finnish
 */
export const QUESTION_KINDS = ['meaning', 'word', 'gap', 'type'] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** Stands where the missing word was in a sentence. */
export const GAP = '_____';

/** One question about one word from the sheet, ready to show. */
export interface WordQuestion {
  kind: QuestionKind;
  item: KnowledgeItem;
  /** What the learner is shown: the word, its translation, or the sentence with GAP in it. */
  cue: string;
  /** In display order. Empty when the answer is typed. */
  options: string[];
  answer: string;
}

/** GET /api/quiz/questions */
export interface WordQuestionsResponse {
  questions: WordQuestion[];
}
