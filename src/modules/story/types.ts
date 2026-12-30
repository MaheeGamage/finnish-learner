/** One part of the story the learner is reading: one row of the sheet's `Feed` tab. */
export interface StoryPart {
  /** 1-based sheet row. */
  rowNumber: number;
  /** Name of the story or book. Empty when the sheet doesn't say. */
  story: string;
  title: string;
  /** The cell as written, with its questions and word meanings. `parsePart` reads it. */
  text: string;
  /** How many of its cards have been reached. 0 when not started. */
  place: number;
  done: boolean;
}

/** Enough to find a part again if rows were added or sorted since it was read. */
export type PartRef = Pick<StoryPart, 'rowNumber' | 'text'>;

/** How far the learner got: the `card`th card `of` all, or the end. */
export type Progress = { card: number; of: number } | 'done';

export interface StoryResponse {
  /** The part to read now and the one after it, as far as there are any. */
  upNext: StoryPart[];
  /** True when there is a story and all of it has been read. */
  caughtUp: boolean;
}

export interface StoryProgressRequest extends PartRef {
  progress: Progress;
}
