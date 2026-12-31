/** What was done: a word looked up, a whole text translated, a question answered, a word practised. */
export const LOG_TYPES = ['lookup', 'translate', 'quiz', 'anki'] as const;
export type LogType = (typeof LOG_TYPES)[number];

/** One row of the sheet's `Log` tab. What doesn't apply is empty. */
export interface LogEntry {
  /** ISO timestamp. */
  date: string;
  type: LogType;
  /** The text or question it happened in: its `ID` in the sheet, or the id of a short post. */
  item: string;
  /** The word, or the question. */
  about: string;
  /** What the word means there, or what was answered. */
  answer: string;
  /** `right` or `wrong`, or the grade of a word. */
  result: string;
  /** The sentence a word was looked up in. */
  sentence: string;
}

/** A looked-up word, as read back from the log. */
export type Lookup = Pick<LogEntry, 'about' | 'answer' | 'sentence'>;

export interface LookupsResponse {
  /** Newest first, each word once. */
  lookups: Lookup[];
}

export interface LogRequest {
  entries: LogEntry[];
}

export interface LogResponse {
  /** False when the sheet has no `Log` tab: the learner doesn't keep a log. */
  logged: boolean;
}
