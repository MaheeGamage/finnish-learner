import { getVocabSheetId } from './sheetSettings';
import { getClientConfig } from '@/config/config.client';
import { notify } from '@/modules/notifications';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

// One coalescing key for all save failures, so a burst (one per word) shows a single
// non-blocking notice rather than spamming the reader.
const SAVE_FAIL_KEY = 'vocab-save-failed';

/** What became of a save. All but the first two mean the word is not in the sheet. */
export type SaveStatus = 'saved' | 'exists' | 'disabled' | 'no-sheet' | 'signed-out' | 'failed';

export function notifySaveFailed(word: string, status: SaveStatus = 'failed') {
  notify({
    variant: 'error',
    message:
      status === 'signed-out'
        ? `Sign in again to save “${word}” to your sheet`
        : `Couldn't save “${word}” to your sheet`,
    dedupeKey: SAVE_FAIL_KEY,
  });
}

/** Why nothing can be saved right now, or null when saving is possible. */
export function getSaveBlocker(): 'disabled' | 'no-sheet' | null {
  // Safe as a sync read: `ConfigGate` resolves the kill-switch before any reader UI can call this.
  if (!getClientConfig().VOCAB_SAVING_ENABLED) return 'disabled';
  return getVocabSheetId() ? null : 'no-sheet';
}

// Words known to be in the sheet, so meeting one again costs no requests. Per page load.
const known = new Set<string>();
const knownKey = (word: string) => `${getVocabSheetId()}:${word.trim().toLowerCase()}`;

export const isKnownSaved = (word: string): boolean => known.has(knownKey(word));

// Saves run one at a time: the server reads the sheet to find the next free row, so two at once
// could pick the same row, or add the same word twice.
let queue: Promise<unknown> = Promise.resolve();

export function saveVocab(
  word: string,
  translation: string,
  sourceLang: string,
  targetLang: string,
  example?: string,
): Promise<SaveStatus> {
  const result = queue.then(() => save(word, translation, sourceLang, targetLang, example));
  queue = result;
  return result;
}

async function save(
  word: string,
  translation: string,
  sourceLang: string,
  targetLang: string,
  example?: string,
): Promise<SaveStatus> {
  const blocker = getSaveBlocker();
  if (blocker) return blocker;
  if (isKnownSaved(word)) return 'exists';

  const key = knownKey(word);
  const status = await post({ word, translation, sourceLang, targetLang, example });
  if (status === 'saved' || status === 'exists') known.add(key);
  // Success stays quiet so reading isn't interrupted.
  if (status === 'signed-out' || status === 'failed') notifySaveFailed(word, status);
  return status;
}

async function post(body: Record<string, string | undefined>): Promise<SaveStatus> {
  try {
    const res = await fetch('/api/vocab', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [SHEET_ID_HEADER]: getVocabSheetId() ?? '' },
      body: JSON.stringify(body),
    });
    if (res.status === 401) return 'signed-out';
    if (!res.ok) return 'failed';
    const data = (await res.json()) as { status?: SaveStatus };
    return data.status ?? 'failed';
  } catch {
    return 'failed';
  }
}
