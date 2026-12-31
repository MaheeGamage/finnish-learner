/**
 * learning-log — public API
 * A history of what the learner looked up and answered, in the `Log` tab of their own sheet. It is
 * for them, and for whoever (or whatever AI) writes their next texts. See docs/sheet-feed.md.
 */

export { fetchLookups, saveLog } from './client';
export type { LogEntry, Lookup, LogType } from './types';
