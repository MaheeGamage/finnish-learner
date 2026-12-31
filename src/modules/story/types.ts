/** One short text of the learner's story: one row of the sheet's `Feed` tab, one card in the feed. */
export interface StoryPart {
  /** 1-based row in the `Feed` tab. */
  rowNumber: number;
  /** Which text it is: its `ID` in the `Content` tab. */
  id: string;
  /** Name of the story or book. Empty when the sheet doesn't say. */
  story: string;
  title: string;
  /** The cell as written, with its word meanings. `parseText` reads it. */
  text: string;
  done: boolean;
}

/** Enough to find a row of the `Feed` tab again if rows were added or sorted since it was shown. */
export type PartRef = Pick<StoryPart, 'rowNumber' | 'id'>;

export interface StoryResponse {
  /** The next parts to read, in order. */
  upNext: StoryPart[];
  /** True when there is a story and all of it has been read. */
  caughtUp: boolean;
}
