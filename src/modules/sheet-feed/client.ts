import { getVocabSheetId } from '@/modules/vocab-store';
import type { ProgressRequest, SheetFeedResponse } from './types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

/** The next items of the learner's feed, with up to `count` texts. Null when the sheet can't be read. */
export async function fetchSheetFeed(count: number): Promise<SheetFeedResponse | null> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return null;
  try {
    const res = await fetch(`/api/feed?count=${count}`, { headers: { [SHEET_ID_HEADER]: sheetId } });
    return res.ok ? ((await res.json()) as SheetFeedResponse) : null;
  } catch {
    return null;
  }
}

/** Saves how far an item is. False when it couldn't be saved. */
export async function saveItemProgress({ rowNumber, id, done, answer }: ProgressRequest): Promise<boolean> {
  try {
    const res = await fetch('/api/feed/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [SHEET_ID_HEADER]: getVocabSheetId() ?? '' },
      body: JSON.stringify({ rowNumber, id, done, answer } satisfies ProgressRequest),
      keepalive: true, // leaving right after tapping Done must not lose it
    });
    return res.ok;
  } catch {
    return false;
  }
}
