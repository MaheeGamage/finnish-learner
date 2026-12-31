import { getSheetsClient } from '@/lib/googleSheetsClient';
import { CONTENT_TAB, FEED_TAB } from '@/modules/vocab-store/adapters/tabs';
import { columnLetter } from '@/modules/vocab-store/adapters/sheetRows';
import type { StoryRepository } from '../ports/StoryRepository';
import type { StoryPart } from '../types';

/** A tab's rows below the header, with cells found by header, so the order of columns is free. */
interface Tab {
  rows: unknown[][];
  width: number;
  column: (header: string) => number;
  cell: (row: unknown[], header: string) => string;
}

function toTab(values: unknown[][] | null | undefined): Tab {
  const [headers = [], ...rows] = values ?? [];
  const names = headers.map((header) => String(header).trim().toLowerCase());
  const column = (header: string) => names.indexOf(header);
  const cell = (row: unknown[], header: string) => String(row[column(header)] ?? '').trim();
  return { rows, width: headers.length, column, cell };
}

/**
 * The story in the learner's sheet (decision 007). `Content` holds the texts, each with an `ID`.
 * `Feed` lists those ids as `Item`, in the order to read them. The app writes nothing but `Done` in
 * `Feed`, and adds that column if it's missing.
 */
export function createGoogleSheetsStoryRepository(spreadsheetId: string): StoryRepository {
  const readTabs = async (wanted: string[]) => {
    const sheets = await getSheetsClient();
    const meta = await sheets.spreadsheets.get({ spreadsheetId });
    const titles = meta.data.sheets?.map((sheet) => sheet.properties?.title);
    if (!wanted.every((title) => titles?.includes(title))) return null;
    const tabs = await Promise.all(
      wanted.map(async (title) => {
        const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${title}'!A1:Z` });
        return toTab(res.data.values);
      }),
    );
    return { sheets, tabs };
  };

  return {
    async list() {
      const found = await readTabs([FEED_TAB, CONTENT_TAB]);
      if (!found) return [];
      const [feed, content] = found.tabs;
      const contentById = new Map(content.rows.map((row) => [content.cell(row, 'id'), row]));
      return feed.rows.flatMap((row, i): StoryPart[] => {
        const id = feed.cell(row, 'item');
        const source = id ? contentById.get(id) : undefined;
        const text = source ? content.cell(source, 'text') : '';
        // Nothing to show: an empty row, or an id that isn't in `Content`.
        if (!source || !text) return [];
        return [
          {
            rowNumber: i + 2,
            id,
            story: content.cell(source, 'story'),
            title: content.cell(source, 'title'),
            text,
            // Any text counts, so a date typed by hand, or an "x" to skip a row, works too.
            done: feed.cell(row, 'done') !== '',
          },
        ];
      });
    },

    async markDone({ rowNumber, id }) {
      const found = await readTabs([FEED_TAB]);
      if (!found) return false;
      const { sheets, tabs: [feed] } = found;
      const isItem = (row?: unknown[]) => row !== undefined && feed.cell(row, 'item') === id;
      // The row may have moved since it was shown. Never write next to another item.
      const index = isItem(feed.rows[rowNumber - 2]) ? rowNumber - 2 : feed.rows.findIndex(isItem);
      if (index < 0) return false;
      if (feed.cell(feed.rows[index], 'done')) return true; // done before, maybe on another device: keep that date

      const doneColumn = feed.column('done');
      const letter = columnLetter(doneColumn < 0 ? feed.width : doneColumn);
      const data = [{ range: `'${FEED_TAB}'!${letter}${index + 2}`, values: [[new Date().toISOString()]] }];
      if (doneColumn < 0) data.push({ range: `'${FEED_TAB}'!${letter}1`, values: [['Done']] });
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: { valueInputOption: 'RAW', data },
      });
      return true;
    },
  };
}
