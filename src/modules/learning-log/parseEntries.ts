import { LOG_TYPES, type LogEntry } from './types.ts';

const MAX_ENTRIES = 100;
const MAX_TEXT_LENGTH = 1000;
const TEXT_FIELDS = ['item', 'about', 'answer', 'result', 'sentence'] as const;

export const isTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(value) && !Number.isNaN(Date.parse(value));

/** An untrusted request body → entries, or null when anything in it is off. Long texts are cut. */
export function parseEntries(body: unknown): LogEntry[] | null {
  const entries = (body as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > MAX_ENTRIES) return null;
  const isEntry = (entry: Partial<LogEntry> | null): entry is LogEntry =>
    !!entry &&
    isTimestamp(entry.date) &&
    LOG_TYPES.some((type) => type === entry.type) &&
    TEXT_FIELDS.every((field) => typeof entry[field] === 'string');
  if (!entries.every(isEntry)) return null;
  const cut = (text: string) => text.slice(0, MAX_TEXT_LENGTH);
  return entries.map(({ date, type, item, about, answer, result, sentence }) => ({
    date,
    type,
    item: cut(item),
    about: cut(about),
    answer: cut(answer),
    result: cut(result),
    sentence: cut(sentence),
  }));
}
