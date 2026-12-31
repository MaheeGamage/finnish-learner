// In-memory stand-in for Google sign-in and one Google Sheet, holding cells as rows of values.
// `rows` is the tab with the words, `tabs` holds any others by name.

/** @type {{ signedIn: boolean, id: string, title: string, rows: (string | number)[][], tabs: Record<string, (string | number)[][]> }} */
export const google = { signedIn: true, id: '', title: 'Vocabulary', rows: [], tabs: {} };

export const auth = async () => (google.signedIn ? { accessToken: 'fake' } : null);

/** Splits `'Tab'!B3` or `'Tab'!A2:Z` into the zero-based cell where it starts. */
function startCell(range) {
  const [, tab, cell] = range.match(/^'(.+)'!(.+)$/);
  const rows = tab === google.title ? google.rows : google.tabs[tab];
  if (!rows) throw new Error(`No tab named ${tab}`);
  const [, letters = 'A', row] = cell.split(':')[0].match(/^([A-Z]+)?(\d+)$/);
  const column = [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  return { rows, row: Number(row) - 1, column };
}

function write(range, values) {
  const start = startCell(range);
  values.forEach((cells, r) => {
    const row = (start.rows[start.row + r] ??= []);
    cells.forEach((value, c) => {
      row[start.column + c] = value;
    });
  });
}

function checkId({ spreadsheetId }) {
  if (spreadsheetId !== google.id) throw new Error(`No spreadsheet ${spreadsheetId}`);
}

export const getSheetsClient = async () => ({
  spreadsheets: {
    get: async (request) => {
      checkId(request);
      // Tabs in `tabs` come first, as they could in a real sheet.
      const titles = [...Object.keys(google.tabs), google.title];
      return { data: { sheets: titles.map((title) => ({ properties: { title } })) } };
    },
    values: {
      get: async (request) => {
        checkId(request);
        const { rows, row } = startCell(request.range);
        const isOneRow = request.range.endsWith('1:1');
        // Sparse cells become empty strings, as Google returns them.
        const values = rows
          .slice(row, isOneRow ? row + 1 : undefined)
          .map((cells) => Array.from(cells, (value) => value ?? ''));
        return { data: { values } };
      },
      update: async (request) => {
        checkId(request);
        write(request.range, request.requestBody.values);
      },
      append: async (request) => {
        checkId(request);
        const { rows } = startCell(request.range);
        rows.push(...request.requestBody.values.map((cells) => [...cells]));
      },
      batchUpdate: async (request) => {
        checkId(request);
        request.requestBody.data.forEach(({ range, values }) => write(range, values));
      },
    },
  },
});
