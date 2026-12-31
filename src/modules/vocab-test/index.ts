/**
 * vocab-test — public API
 * The knowledge-testing (quiz) feature. Two swappable ports — TestMechanism (how to grade /
 * schedule) and SessionSelector (what to test) — plus a KnowledgeRepository over the vocab
 * sheet. Default wiring in service.ts; client entry points for the UI below.
 * `questions/` turns the sheet's words into questions with a right answer (choose, fill in, type).
 */

export { fetchQuizCards, fetchQuizSession, fetchWordQuestions, submitQuizResult } from './client';
export type { LoadFailure, QuizSessionResult, WordQuestionsResult } from './client';
export { default as QuizCardView } from './components/QuizCardView';
export { default as WordQuestionView } from './components/WordQuestionView';
export { default as AnswerOptions } from './components/AnswerOptions';
export { judgeAnswer, OUTCOME_GRADE } from './questions/judgeAnswer';
export type { Outcome } from './questions/judgeAnswer';
export { GAP, QUESTION_KINDS } from './questions/types';
export type { QuestionKind, WordQuestion } from './questions/types';
export type {
  Status,
  Grade,
  Direction,
  KnowledgeItem,
  ReviewState,
  QuizCard,
  NamedCard,
} from './types';
