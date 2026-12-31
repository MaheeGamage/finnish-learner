import { getSheetsClient } from '@/lib/googleSheetsClient';
import { CONTENT_TAB, FEED_TAB, QUIZ_TAB } from '@/modules/vocab-store/adapters/tabs';
import { columnLetter } from '@/modules/vocab-store/adapters/sheetRows';
import { parseAnki } from '../parseAnki';
import { parseQuiz } from '../parseQuiz';
import type { SheetFeedRepository } from '../ports/SheetFeedRepository';
import type { FeedItem, ItemRef } from '../types';

/** A tab's rows below the header, with cells found by header, so the order of columns is free. */
interface Tab {
  rows: unknown[][];
  headers: string[];
  cell: (row: unknown[], header: string) => string;
}

function toTab(values: unknown[][] | null | undefined): Tab {
  const [first = [], ...rows] = values ?? [];
  const headers = first.map((header) => String(header).trim().toLowerCase());
  return { rows, headers, cell: (row, header) => String(row[headers.indexOf(header)] ?? '').trim() };
}

const byId = (tab: Tab) => new Map(tab.rows.map((row) => [tab.cell(row, 'id'), row]));

/** Turns a row of `Feed` into what it refers to. Null when that isn't there, or can't be shown. */
function itemReader(content: Tab, quiz: Tab): (ref: ItemRef, answer: string) => FeedItem | null {
  const texts = byId(content);
  const questions = byId(quiz);
  const wrongHeaders = quiz.headers.filter((header) => header.startsWith('wrong'));
  return (ref, answer) => {
    if (!ref.id) return null;
    const anki = parseAnki(ref.id, answer);
    if (anki) return { ...ref, kind: 'anki', ...anki };

    const textRow = texts.get(ref.id);
    const text = textRow && content.cell(textRow, 'text');
    if (text) {
      return { ...ref, kind: 'text', story: content.cell(textRow, 'story'), title: content.cell(textRow, 'title'), text };
    }

    const row = questions.get(ref.id);
    const wrong = wrongHeaders.map((header) => (row ? quiz.cell(row, header) : ''));
    const question = row && parseQuiz(quiz.cell(row, 'question'), quiz.cell(row, 'right'), wrong);
    return question ? { ...ref, kind: 'quiz', ...question } : null;
  };
}

/**
 * The feed in the learner's sheet (decision 007). `Feed` lists, as `Item`, what to show and in what
 * order: the `ID` of a text in `Content` or of a question in `Quiz`, or `anki` for
 * flashcards. The app writes nothing but `Done` and `Answer` in `Feed`, and adds those columns if
 * they're missing.
 */
export function createGoogleSheetsFeedRepository(spreadsheetId: string): SheetFeedRepository {
  /** Reads some tabs. One that doesn't exist is read as empty. */
  const readTabs = async (wanted: string[]) => {
    const sheets = await getSheetsClient();
    const meta = await sheets.spreadsheets.get({ spreadsheetId });
    const titles = meta.data.sheets?.map((sheet) => sheet.properties?.title);
    const tabs = await Promise.all(
      wanted.map(async (title) => {
        if (!titles?.includes(title)) return toTab([]);
        const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${title}'!A1:Z` });
        return toTab(res.data.values);
      }),
    );
    return { sheets, tabs };
  };

  return {
    async list() {
      const [feed, content, quiz] = (await readTabs([FEED_TAB, CONTENT_TAB, QUIZ_TAB])).tabs;
      const read = itemReader(content, quiz);
      return feed.rows.flatMap((row, i) => {
        const item = read({ rowNumber: i + 2, id: feed.cell(row, 'item') }, feed.cell(row, 'answer'));
        // Any text counts as done, so a date typed by hand, or an "x" to skip a row, works too.
        return item ? [{ item, done: feed.cell(row, 'done') !== '' }] : [];
      });
    },

    async saveProgress({ rowNumber, id, done, answer }) {
      const { sheets, tabs: [feed] } = await readTabs([FEED_TAB]);
      const isItem = (row?: unknown[]) => row !== undefined && feed.cell(row, 'item') === id;
      const isDone = (row: unknown[]) => feed.cell(row, 'done') !== '';
      // The row may have moved since it was shown. Never write next to another item. The same item
      // can be listed many times: then the first one still to do is meant.
      const index = isItem(feed.rows[rowNumber - 2])
        ? rowNumber - 2
        : [feed.rows.findIndex((row) => isItem(row) && !isDone(row)), feed.rows.findIndex(isItem)].find((i) => i >= 0);
      if (index === undefined) return false;
      if (isDone(feed.rows[index])) return true; // done before, maybe on another device: keep that

      const headers = [...feed.headers];
      const data: { range: string; values: string[][] }[] = [];
      const write = (header: string, value: string) => {
        let column = headers.indexOf(header.toLowerCase());
        if (column < 0) {
          column = headers.push(header.toLowerCase()) - 1;
          data.push({ range: `'${FEED_TAB}'!${columnLetter(column)}1`, values: [[header]] });
        }
        data.push({ range: `'${FEED_TAB}'!${columnLetter(column)}${index + 2}`, values: [[value]] });
      };
      if (done) write('Done', new Date().toISOString());
      if (answer) write('Answer', answer);
      if (data.length === 0) return true;
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: { valueInputOption: 'RAW', data },
      });
      return true;
    },
  };
}
