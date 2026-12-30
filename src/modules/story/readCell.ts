// The `Read` column, in words a person can read and change in the sheet:
// empty = not started, "3 of 6" = in the middle, anything else (normally a date) = finished.
import type { Progress } from './types';

const IN_PROGRESS = /^(\d+) of \d+$/;

export function parseReadCell(cell: string): { place: number; done: boolean } {
  const value = cell.trim();
  const [, card] = value.match(IN_PROGRESS) ?? [];
  if (card) return { place: Number(card), done: false };
  return { place: 0, done: value !== '' };
}

export const formatReadCell = (progress: Progress, now: Date): string =>
  progress === 'done' ? now.toISOString() : `${progress.card} of ${progress.of}`;

/** Progress only moves forward, so an older device or a late request can't undo it. */
export function isAhead(progress: Progress, cell: string): boolean {
  const { place, done } = parseReadCell(cell);
  return !done && (progress === 'done' || progress.card > place);
}
