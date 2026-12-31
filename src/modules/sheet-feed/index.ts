/**
 * sheet-feed — public API
 * The feed laid out in the learner's own sheet: short texts, questions and places for flashcards, in
 * the order its writer chose, together with what is done. That makes it the same on every device.
 * Anyone, or any AI, can write it: the format is in docs/sheet-feed.md.
 */

export { fetchSheetFeed, saveItemProgress } from './client';
export { parseText, isNote, meaningIn } from './parseText';
export type { Meaning } from './parseText';
export type { AnkiItem, FeedItem, ItemRef, QuizItem, SheetFeedResponse, TextItem } from './types';
