import { getSheetsClient } from '@/lib/googleSheetsClient';
import { STORY_TAB } from '@/modules/vocab-store/adapters/tabs';
import { columnLetter } from '@/modules/vocab-store/adapters/sheetRows';
import type { StoryRepository } from '../ports/StoryRepository';
import type { StoryPart } from '../types';
import { formatReadCell, isAhead, parseReadCell } from '../readCell';

const cell = (row: unknown[], column: number): string => (column < 0 ? '' : String(row[column] ?? ''));

/**
 * The story in the sheet's `Feed` tab (decision 007). Columns are found by header, so their order is
 * free. `Text` is the only one needed. The app writes nothing but `Read`, and adds it if it's missing.
 */
export function createGoogleSheetsStoryRepository(spreadsheetId: string): StoryRepository {
  const readTab = async () => {
    const sheets = await getSheetsClient();
    const meta = await sheets.spreadsheets.get({ spreadsheetId });
    if (!meta.data.sheets?.some((sheet) => sheet.properties?.title === STORY_TAB)) return null;

    const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${STORY_TAB}'!A1:Z` });
    const [headers = [], ...rows] = res.data.values ?? [];
    const names = headers.map((header) => String(header).trim().toLowerCase());
    const column = (name: string) => names.indexOf(name);
    if (column('text') < 0) return null;
    return { sheets, headers, rows, column };
  };

  return {
    async list() {
      const tab = await readTab();
      if (!tab) return [];
      const { rows, column } = tab;
      return rows
        .map((row, i): StoryPart => ({
          rowNumber: i + 2,
          story: cell(row, column('story')).trim(),
          title: cell(row, column('title')).trim(),
          text: cell(row, column('text')),
          ...parseReadCell(cell(row, column('read'))),
        }))
        .filter((part) => part.text.trim());
    },

    async saveProgress({ rowNumber, text }, progress) {
      const tab = await readTab();
      if (!tab) return false;
      const { sheets, headers, rows, column } = tab;
      const hasText = (row?: unknown[]) => row !== undefined && cell(row, column('text')) === text;
      // The row may have moved since the part was opened. Never write next to another text.
      const index = hasText(rows[rowNumber - 2]) ? rowNumber - 2 : rows.findIndex(hasText);
      if (index < 0) return false;

      const readColumn = column('read');
      if (!isAhead(progress, cell(rows[index], readColumn))) return true;

      const letter = columnLetter(readColumn < 0 ? headers.length : readColumn);
      const data = [{ range: `'${STORY_TAB}'!${letter}${index + 2}`, values: [[formatReadCell(progress, new Date())]] }];
      if (readColumn < 0) data.push({ range: `'${STORY_TAB}'!${letter}1`, values: [['Read']] });
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: { valueInputOption: 'RAW', data },
      });
      return true;
    },
  };
}
