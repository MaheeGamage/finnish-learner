import { getSheetsClient } from '@/lib/googleSheetsClient';
import { LOG_TAB } from '@/modules/vocab-store/adapters/tabs';
import type { LogRepository } from '../ports/LogRepository';
import type { LogEntry, Lookup } from '../types';

const HEADERS = ['Date', 'Type', 'Item', 'About', 'Answer', 'Result', 'Sentence'];

/** Header in the sheet → field of an entry. */
const fieldOf = (header: unknown) => String(header).trim().toLowerCase() as keyof LogEntry;

/**
 * The log in the learner's sheet (decision 007). It is on when there is a `Log` tab: the app never
 * makes one, so sheets without it stay as they are. Columns are found by header, in any order.
 */
export function createGoogleSheetsLogRepository(spreadsheetId: string): LogRepository {
  /** The client, or null when there is no log. */
  const openLog = async () => {
    const sheets = await getSheetsClient();
    const meta = await sheets.spreadsheets.get({ spreadsheetId });
    return meta.data.sheets?.some((sheet) => sheet.properties?.title === LOG_TAB) ? sheets : null;
  };

  return {
    async add(entries) {
      const sheets = await openLog();
      if (!sheets) return false;
      const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${LOG_TAB}'!1:1` });
      const existing = res.data.values?.[0] ?? [];
      const headers = existing.length > 0 ? existing : HEADERS;
      const rows = entries.map((entry) => headers.map((header) => entry[fieldOf(header)] ?? ''));
      // Google finds the end of the table itself, so two devices never write over each other.
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `'${LOG_TAB}'!A1`,
        valueInputOption: 'RAW', // a sentence starting with "=" must not become a formula
        requestBody: { values: existing.length > 0 ? rows : [HEADERS, ...rows] },
      });
      return true;
    },

    async lookupsSince(since) {
      const sheets = await openLog();
      if (!sheets) return [];
      const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${LOG_TAB}'!A1:Z` });
      const [headers = [], ...rows] = res.data.values ?? [];
      const fields = headers.map(fieldOf);
      const cell = (row: unknown[], field: keyof LogEntry) => String(row[fields.indexOf(field)] ?? '').trim();
      const byWord = new Map<string, Lookup>();
      for (const row of rows.reverse()) {
        const about = cell(row, 'about');
        // Timestamps in one format sort as text.
        if (cell(row, 'type') !== 'lookup' || !about || cell(row, 'date') < since || byWord.has(about)) continue;
        byWord.set(about, { about, answer: cell(row, 'answer'), sentence: cell(row, 'sentence') });
      }
      return [...byWord.values()];
    },
  };
}
