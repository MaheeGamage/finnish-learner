import { LEVELS, type Level } from '../content/posts/types.ts';

const STORAGE_KEY = 'finnish_feed_progress';

/** Where the reader is, kept on this device. What they chose is in `preferences.ts`. */
export interface FeedProgress {
  level: Level;
  /** Ids of posts already read. */
  done: string[];
}

export const DEFAULT_PROGRESS: FeedProgress = { level: 'A1', done: [] };

/** Stored text → progress. Each bad or missing field falls back to its own default. */
export function parseProgress(raw: string | null): FeedProgress {
  let data: Partial<Record<keyof FeedProgress, unknown>> | null = null;
  try {
    data = JSON.parse(raw ?? 'null');
  } catch {
    // Not JSON: treated as nothing stored.
  }
  return {
    level: LEVELS.find((level) => level === data?.level) ?? DEFAULT_PROGRESS.level,
    done: Array.isArray(data?.done) ? data.done.filter((id): id is string => typeof id === 'string') : [],
  };
}

export function loadProgress(): FeedProgress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_PROGRESS; // on the server, or storage is blocked
  }
}

export function saveProgress(progress: FeedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error('Error saving feed progress:', error);
  }
}
