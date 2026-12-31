import type { LogEntry, Lookup } from '../types';

/** What the learner did, in the order it happened. Entries are only ever added. */
export interface LogRepository {
  /** False when the learner doesn't keep a log. */
  add(entries: LogEntry[]): Promise<boolean>;
  /** Words looked up since an ISO timestamp, newest first, each word once. */
  lookupsSince(since: string): Promise<Lookup[]>;
}
