import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../testing/appImports.mjs';
import { google } from '../../../testing/fakeGoogle.mjs';

process.env.AUTH_GOOGLE_ID ??= 'test';
process.env.AUTH_GOOGLE_SECRET ??= 'test';
const { POST } = await import('./route.ts');

const save = async (word: string, translation: string, example?: string) => {
  const response = await POST(
    new Request('http://localhost/api/vocab', {
      method: 'POST',
      headers: { 'x-vocab-sheet-id': google.id },
      body: JSON.stringify({ word, translation, example }),
    }),
  );
  return { code: response.status, status: (await response.json()).status };
};

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.rows = [
    ['Finnish', 'Translation', 'Status', 'Example', 'Last Tested', 'Review Interval'],
    ['talo', 'house', 'New', '', '', ''],
    ['', '', 'filled by a formula', '', '', ''],
  ];
});

test('a new word goes right below the last one and leaves other columns alone', async () => {
  assert.deepEqual(await save('mennä', 'go', 'Eilen menimme kotiin.'), { code: 200, status: 'saved' });
  assert.deepEqual(google.rows[2], ['mennä', 'go', 'filled by a formula', 'Eilen menimme kotiin.', '', '']);
  assert.equal(google.rows.length, 3);
});

test('a word already in the sheet changes nothing', async () => {
  const before = structuredClone(google.rows);
  assert.deepEqual(await save('Talo', 'building', 'Talo on iso.'), { code: 200, status: 'exists' });
  assert.deepEqual(google.rows, before);
});

test('being signed out is reported and writes nothing', async () => {
  const before = structuredClone(google.rows);
  google.signedIn = false;
  assert.equal((await save('mennä', 'go')).code, 401);
  assert.deepEqual(google.rows, before);
});
