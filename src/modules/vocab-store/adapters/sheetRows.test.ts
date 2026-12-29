import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { sheets_v4 } from 'googleapis';
import { addVocabRow, columnLetter, hasWord, nextRowNumber } from './sheetRows.ts';

// Finnish, Translation, Status, Word Type, Example, Notes, Last Tested, Review Interval
const HEADERS = {
  Finnish: 0, Translation: 1, Status: 2, 'Word Type': 3, Example: 4, Notes: 5, 'Last Tested': 6, 'Review Interval': 7,
};
const ROWS = [['talo', 'house', 'New'], ['mennä', 'go', 'New']];
const WORD = { Finnish: 'järvi', Translation: 'lake', Example: 'Uimme järvessä.' };

/** Records the write requests made against a sheet described by `sheet`. */
function fakeSheets(sheet: sheets_v4.Schema$Sheet) {
  const calls: { kind: string; body: unknown }[] = [];
  const client = {
    spreadsheets: {
      get: async () => ({
        data: { sheets: [{ properties: { title: 'Vocabulary', sheetId: 7, gridProperties: { rowCount: 1000 } }, ...sheet }] },
      }),
      batchUpdate: async (p: { requestBody: { requests: unknown } }) =>
        void calls.push({ kind: 'structure', body: p.requestBody.requests }),
      values: {
        batchUpdate: async (p: { requestBody: { data: unknown } }) =>
          void calls.push({ kind: 'values', body: p.requestBody.data }),
      },
    },
  };
  return { client: client as unknown as sheets_v4.Sheets, calls };
}

const add = async (sheet: sheets_v4.Schema$Sheet, rows: unknown[][] = ROWS, headers: Record<string, number> = HEADERS) => {
  const { client, calls } = fakeSheets(sheet);
  await addVocabRow(client, 'id', 'Vocabulary', headers, rows, WORD);
  return calls;
};
const cellsInRow = (row: number) => [
  { range: `'Vocabulary'!A${row}`, values: [['järvi']] },
  { range: `'Vocabulary'!B${row}`, values: [['lake']] },
  { range: `'Vocabulary'!E${row}`, values: [['Uimme järvessä.']] },
];

test('columnLetter goes past Z', () => {
  assert.deepEqual([0, 25, 26].map(columnLetter), ['A', 'Z', 'AA']);
});

test('hasWord ignores case and spaces', () => {
  assert.equal(hasWord([[' Talo ']], 0, 'talo'), true);
  assert.equal(hasWord([['talossa']], 0, 'talo'), false);
});

test('nextRowNumber ignores rows filled only by a formula in another column', () => {
  const rows = [['talo', 'house', 'New'], ...Array.from({ length: 998 }, () => ['', '', 'New'])];
  assert.equal(nextRowNumber(rows, [0, 1]), 3);
  assert.equal(nextRowNumber([], [0, 1]), 2);
});

test('a plain sheet gets the word in the next row, only in its own cells', async () => {
  assert.deepEqual(await add({}), [{ kind: 'values', body: cellsInRow(4) }]);
});

test('the sentence is left out when the sheet has no Example column', async () => {
  const [{ body }] = await add({}, ROWS, { Finnish: 0, Translation: 1 });
  assert.deepEqual(body, cellsInRow(4).slice(0, 2));
});

test('a sheet with no rows left grows first', async () => {
  const calls = await add({ properties: { title: 'Vocabulary', sheetId: 7, gridProperties: { rowCount: 3 } } });
  assert.deepEqual(calls.map((c) => c.kind), ['structure', 'values']);
});

test('a full table grows to hold the word', async () => {
  const calls = await add({ tables: [{ tableId: 't1', range: { endRowIndex: 3, startColumnIndex: 0, endColumnIndex: 8 } }] });
  const value = (stringValue: string) => ({ userEnteredValue: { stringValue } });
  assert.deepEqual(calls, [{
    kind: 'structure',
    body: [{
      appendCells: {
        tableId: 't1',
        rows: [{ values: [value('järvi'), value('lake'), {}, {}, value('Uimme järvessä.')] }],
        fields: 'userEnteredValue',
      },
    }],
  }]);
});

test('a table with a free row is filled in place', async () => {
  const calls = await add({ tables: [{ tableId: 't1', range: { endRowIndex: 10, startColumnIndex: 0, endColumnIndex: 8 } }] });
  assert.deepEqual(calls, [{ kind: 'values', body: cellsInRow(4) }]);
});

test("a table's footer is never overwritten", async () => {
  const calls = await add({
    tables: [{
      tableId: 't1',
      range: { endRowIndex: 4, startColumnIndex: 0, endColumnIndex: 8 },
      rowsProperties: { footerColorStyle: { rgbColor: {} } },
    }],
  });
  assert.deepEqual(calls.map((c) => c.kind), ['structure']);
});
