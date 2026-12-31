/** Where an item stands in the `Feed` tab. Enough to find its row again if rows were added or sorted. */
export interface ItemRef {
  /** 1-based row in the `Feed` tab. */
  rowNumber: number;
  /** What the row says: the `ID` of a text or a question, or `anki` with what goes with it. */
  id: string;
}

/** A short text from the `Content` tab. */
export interface TextItem extends ItemRef {
  kind: 'text';
  /** Name of the story or book. Empty when the sheet doesn't say. */
  story: string;
  title: string;
  /** The cell as written, with its word meanings. `parseText` reads it. */
  text: string;
}

/** A question from the `Quiz` tab. */
export interface QuizItem extends ItemRef {
  kind: 'quiz';
  prompt: string;
  lang: 'fi' | 'en';
  /** The right one first. */
  options: string[];
}

/** A place for flashcards with the learner's own words. */
export interface AnkiItem extends ItemRef {
  kind: 'anki';
  /** The words the row names, less those graded before. */
  words: string[];
  /** How many words to pick from those that are due, when it names none. */
  due: number;
  /** What was graded before, when the row was left halfway. */
  answer: string;
}

/** One row of the `Feed` tab, one card in the feed. To add a kind: give it a tab, and read it in the adapter. */
export type FeedItem = TextItem | QuizItem | AnkiItem;

export interface SheetFeedResponse {
  /** The next items, in the order of the sheet. */
  upNext: FeedItem[];
  /** True when there is a feed and all of it is done. */
  caughtUp: boolean;
}

export interface ProgressRequest extends ItemRef {
  /** False for flashcards with words left. */
  done: boolean;
  /** What was answered, for a question or flashcards. */
  answer?: string;
}
