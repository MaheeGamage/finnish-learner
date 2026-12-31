/** Where an item stands in the `Feed` tab. Enough to find its row again if rows were added or sorted. */
export interface ItemRef {
  /** 1-based row in the `Feed` tab. */
  rowNumber: number;
  /** What the row says: the `ID` of a text or a question, or `anki`. */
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

/** A place for one of the learner's own words. Which word is decided when it's shown. */
export interface AnkiItem extends ItemRef {
  kind: 'anki';
}

/** One row of the `Feed` tab, one card in the feed. To add a kind: give it a tab, and read it in the adapter. */
export type FeedItem = TextItem | QuizItem | AnkiItem;

export interface SheetFeedResponse {
  /** The next items, in the order of the sheet. */
  upNext: FeedItem[];
  /** True when there is a feed and all of it is done. */
  caughtUp: boolean;
}

export interface DoneRequest extends ItemRef {
  /** What was answered, for a question or a flashcard. */
  answer?: string;
}
