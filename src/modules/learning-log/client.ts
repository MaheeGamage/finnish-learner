import { getVocabSheetId } from '@/modules/vocab-store';
import type { LogEntry, LogRequest, Lookup, LookupsResponse } from './types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

/** Adds entries to the log. False when it's worth trying again. Without a log there is nothing to save. */
export async function saveLog(entries: LogEntry[]): Promise<boolean> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return true;
  try {
    const res = await fetch('/api/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [SHEET_ID_HEADER]: sheetId },
      body: JSON.stringify({ entries } satisfies LogRequest),
      keepalive: true, // the last ones are sent while leaving the page
    });
    return res.status < 500; // signed out, or refused: the same again won't help
  } catch {
    return false;
  }
}

/** Words looked up since `since`, on any device. Empty when that can't be read. */
export async function fetchLookups(since: Date): Promise<Lookup[]> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return [];
  try {
    const query = new URLSearchParams({ since: since.toISOString() });
    const res = await fetch(`/api/log?${query}`, { headers: { [SHEET_ID_HEADER]: sheetId } });
    return res.ok ? ((await res.json()) as LookupsResponse).lookups : [];
  } catch {
    return [];
  }
}
