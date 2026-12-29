import type { sheets_v4 } from 'googleapis';

type Rows = readonly (readonly unknown[])[];

const text = (value: unknown): string => String(value ?? '').trim();

/** 0-based column index → A1 column letters (0→A, 25→Z, 26→AA). */
export function columnLetter(index: number): string {
  let n = index;
  let letters = '';
  do {
    letters = String.fromCharCode((n % 26) + 65) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return letters;
}

/** Case-insensitive and trimmed, so the same word isn't saved twice. */
export const hasWord = (rows: Rows, column: number, word: string): boolean =>
  rows.some((row) => text(row[column]).toLowerCase() === word.trim().toLowerCase());

/**
 * The 1-based sheet row after the last one in use, given the rows from row 2 down. Only the columns
 * the app uses count: a formula filled down the whole sheet (like a `Status` column) would
 * otherwise make every row look used, and new words would land far below the others.
 */
export function nextRowNumber(rows: Rows, columns: number[]): number {
  for (let i = rows.length - 1; i >= 0; i--) {
    if (columns.some((c) => text(rows[i][c]) !== '')) return i + 3;
  }
  return 2;
}

const APP_COLUMNS = ['Finnish', 'Translation', 'Example', 'Last Tested', 'Review Interval'];

/** Adds one word below the existing ones, touching only the cells named in `values`. */
export async function addVocabRow(
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  headers: Record<string, number>,
  rows: Rows,
  values: Record<string, string>,
): Promise<void> {
  const cells = Object.entries(values).filter(([header]) => headers[header] !== undefined);
  const row = nextRowNumber(
    rows,
    APP_COLUMNS.map((h) => headers[h]).filter((c) => c !== undefined),
  );

  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'sheets(properties(sheetId,title,gridProperties(rowCount)),tables(tableId,range,rowsProperties))',
  });
  const sheet = meta.data.sheets?.find((s) => s.properties?.title === sheetName);
  if (!sheet) throw new Error(`Tab not found: ${sheetName}`);

  // A Google Sheets "Table" that is full has to grow, or the new row ends up outside it.
  const wordColumn = headers['Finnish'];
  const table = sheet.tables?.find(
    ({ range: r }) =>
      (r?.startRowIndex ?? 0) === 0 &&
      wordColumn >= (r?.startColumnIndex ?? 0) &&
      wordColumn < (r?.endColumnIndex ?? Infinity),
  );
  const footerRows = table?.rowsProperties?.footerColorStyle ? 1 : 0;
  if (table && row > (table.range?.endRowIndex ?? Infinity) - footerRows) {
    const firstColumn = table.range?.startColumnIndex ?? 0;
    const lastColumn = Math.max(...cells.map(([header]) => headers[header]));
    const rowData = Array.from({ length: lastColumn - firstColumn + 1 }, (): sheets_v4.Schema$CellData => ({}));
    for (const [header, value] of cells) {
      rowData[headers[header] - firstColumn] = { userEnteredValue: { stringValue: value } };
    }
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          { appendCells: { tableId: table.tableId, rows: [{ values: rowData }], fields: 'userEnteredValue' } },
        ],
      },
    });
    return;
  }

  if (row > (sheet.properties?.gridProperties?.rowCount ?? Infinity)) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ appendDimension: { sheetId: sheet.properties?.sheetId, dimension: 'ROWS', length: 1 } }],
      },
    });
  }
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: 'RAW', // a sentence starting with "=" must not become a formula
      data: cells.map(([header, value]) => ({
        range: `'${sheetName}'!${columnLetter(headers[header])}${row}`,
        values: [[value]],
      })),
    },
  });
}
