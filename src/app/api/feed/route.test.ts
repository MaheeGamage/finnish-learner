import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../testing/appImports.mjs';
import { google } from '../../../testing/fakeGoogle.mjs';
import type { SheetFeedResponse } from '../../../modules/sheet-feed/types.ts';

process.env.AUTH_GOOGLE_ID ??= 'test';
process.env.AUTH_GOOGLE_SECRET ??= 'test';
const { GET } = await import('./route.ts');
const { POST } = await import('./progress/route.ts');
const { GET: getWords } = await import('../vocab/route.ts');

const headers = { 'x-vocab-sheet-id': 'sheet-1' };
const open = async (query = '') => {
  const response = await GET(new Request(`http://localhost/api/feed${query}`, { headers }));
  return { status: response.status, ...((await response.json()) as SheetFeedResponse) };
};
const done = async (rowNumber: unknown, id: unknown, answer?: unknown, isDone: unknown = true) => {
  const body = JSON.stringify({ rowNumber, id, answer, done: isDone });
  return (await POST(new Request('http://localhost/api/feed/progress', { method: 'POST', headers, body }))).status;
};

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.title = 'Vocabulary';
  google.rows = [['Finnish', 'Translation', 'Last Tested', 'Review Interval'], ['kissa', 'cat']];
  google.tabs = {
    Content: [
      ['ID', 'Story', 'Title', 'Text'],
      ['m-3', 'Metsä', 'Kolmas', 'Kolme.'],
      ['m-1', 'Metsä', 'Ensimmäinen', 'Yksi.'],
      ['m-2', 'Metsä', 'Toinen', 'Kaksi.'],
    ],
    Feed: [['Item', 'Done'], ['m-1', '2026-12-29'], ['m-2'], ['m-3']],
  };
});

test('the feed lists the texts in its own order, without the ones that are done', async () => {
  const { upNext, caughtUp } = await open();
  assert.equal(caughtUp, false);
  assert.deepEqual(upNext, [
    { kind: 'text', rowNumber: 3, id: 'm-2', story: 'Metsä', title: 'Toinen', text: 'Kaksi.' },
    { kind: 'text', rowNumber: 4, id: 'm-3', story: 'Metsä', title: 'Kolmas', text: 'Kolme.' },
  ]);
  assert.equal((await open('?count=1')).upNext.length, 1);
});

test('done saves only the Done cell of that row', async () => {
  const before = structuredClone(google.tabs);
  assert.equal(await done(3, 'm-2'), 200);
  assert.match(String(google.tabs.Feed[2][1]), /^\d{4}-\d\d-\d\dT/);
  google.tabs.Feed[2].length = 1;
  assert.deepEqual(google.tabs, before);
});

test('done twice keeps the first date', async () => {
  assert.equal(await done(2, 'm-1'), 200);
  assert.equal(google.tabs.Feed[1][1], '2026-12-29');
});

test('a row that moved is found by its id, and one that is gone changes nothing', async () => {
  google.tabs.Feed.splice(1, 0, ['m-3', 'x']);
  assert.equal(await done(3, 'm-2'), 200);
  assert.equal(google.tabs.Feed[2][1], '2026-12-29');
  assert.match(String(google.tabs.Feed[3][1]), /T/);

  const before = structuredClone(google.tabs);
  assert.equal(await done(3, 'gone'), 409);
  assert.deepEqual(google.tabs, before);
});

test('the same text can be in the feed twice', async () => {
  google.tabs.Feed = [['Item', 'Done'], ['m-1', '2026-12-29'], ['m-1']];
  assert.deepEqual((await open()).upNext.map((part) => part.rowNumber), [3]);
  await done(3, 'm-1');
  assert.equal((await open()).caughtUp, true);
});

test('ids that are not in Content, empty texts and empty rows are skipped', async () => {
  google.tabs.Content.push(['empty', 'Metsä', 'Tyhjä', ' ']);
  google.tabs.Feed = [['Item', 'Done'], ['typo'], [''], ['empty'], ['m-3']];
  assert.deepEqual((await open()).upNext.map((part) => part.id), ['m-3']);
});

test('the Done column is added when needed, after the others', async () => {
  google.tabs.Feed = [['Item', 'Note'], ['m-1', 'first'], ['m-2']];
  await done(3, 'm-2');
  assert.deepEqual(google.tabs.Feed[0], ['Item', 'Note', 'Done']);
  assert.match(String(google.tabs.Feed[2][2]), /T/);
});

test('texts, questions and places for words come in the order of the feed', async () => {
  google.tabs.Quiz = [
    ['ID', 'Question', 'Right', 'Wrong 1', 'Wrong 2'],
    ['q-1', 'Montako?', 'yksi', 'kaksi', 'kolme'],
    ['q-2', 'Kuka?', 'Matti', 'Matti'],
  ];
  google.tabs.Feed = [['Item', 'Done'], ['q-1'], ['m-1'], ['Anki'], ['q-2'], ['m-2'], ['anki']];
  const { upNext } = await open('?count=1');
  assert.deepEqual(upNext, [
    { kind: 'quiz', rowNumber: 2, id: 'q-1', prompt: 'Montako?', lang: 'fi', options: ['yksi', 'kaksi', 'kolme'] },
    { kind: 'text', rowNumber: 3, id: 'm-1', story: 'Metsä', title: 'Ensimmäinen', text: 'Yksi.' },
    { kind: 'anki', rowNumber: 4, id: 'Anki', words: [], due: 1, answer: '' },
  ], 'the question with two equal options is skipped');
});

test('an answer is saved next to Done, and a repeated item is marked once', async () => {
  google.tabs.Feed = [['Item', 'Done'], ['anki', '2026-12-29'], ['m-1'], ['anki'], ['anki']];
  assert.equal(await done(4, 'anki', 'kissa: good'), 200);
  assert.deepEqual(google.tabs.Feed[0], ['Item', 'Done', 'Answer']);
  assert.equal(google.tabs.Feed[3][2], 'kissa: good');
  assert.deepEqual([google.tabs.Feed[1], google.tabs.Feed[2], google.tabs.Feed[4]], [['anki', '2026-12-29'], ['m-1'], ['anki']]);

  // Shown in row 3, where there is a text now: the next one still to do is meant.
  assert.equal(await done(3, 'anki', 'talo: again'), 200);
  assert.equal(google.tabs.Feed[4][2], 'talo: again');
  assert.equal(google.tabs.Feed[1][2], undefined);
});

test('flashcards left halfway go on with the words that are left', async () => {
  google.tabs.Feed = [['Item', 'Done', 'Answer'], ['anki: talo, kissa, juna'], ['anki 3']];
  assert.equal(await done(2, 'anki: talo, kissa, juna', 'talo: good', false), 200);
  assert.equal(await done(3, 'anki 3', 'järvi: again, talvi: easy', false), 200);
  assert.deepEqual(google.tabs.Feed[1].filter(Boolean), ['anki: talo, kissa, juna', 'talo: good']);
  const { upNext } = await open();
  assert.deepEqual(upNext.map((item) => item.kind === 'anki' && [item.words, item.due]), [[['kissa', 'juna'], 0], [[], 1]]);

  assert.equal(await done(2, 'anki: talo, kissa, juna', 'talo: good, kissa: hard, juna: good'), 200);
  assert.match(String(google.tabs.Feed[1][1]), /T/);
  assert.equal(google.tabs.Feed[1][2], 'talo: good, kissa: hard, juna: good');
});

test('missing tabs, an empty feed and a finished story are told apart', async () => {
  google.tabs.Feed = google.tabs.Feed.slice(0, 2);
  assert.deepEqual(await open(), { status: 200, upNext: [], caughtUp: true });
  google.tabs.Feed = [];
  assert.deepEqual(await open(), { status: 200, upNext: [], caughtUp: false });
  delete google.tabs.Content;
  assert.deepEqual(await open(), { status: 200, upNext: [], caughtUp: false });
});

test('the words are never looked for in the tabs of the feed', async () => {
  google.tabs.Quiz = [['ID', 'Question']];
  google.tabs.Log = [['Date']];
  google.title = 'Sanat'; // the other tabs come first in this sheet
  const response = await getWords(new Request('http://localhost/api/vocab', { headers }));
  const { items } = (await response.json()) as { items: { word: string }[] };
  assert.deepEqual(items.map(({ word }) => word), ['kissa']);
});

test('bad requests, signed-out readers and unreachable sheets are reported', async () => {
  for (const count of ['0', '1.5', 'all', '1000']) assert.equal((await open(`?count=${count}`)).status, 400);
  assert.equal(await done('3', 'm-2'), 400);
  assert.equal(await done(3, ''), 400);
  assert.equal(await done(3, 'm-2', 'x'.repeat(2001)), 400);
  assert.equal(await done(3, 'm-2', 'x', 'yes'), 400);
  google.id = 'deleted';
  assert.equal((await open()).status, 502);
  google.signedIn = false;
  assert.equal((await open()).status, 401);
  assert.equal(await done(3, 'm-2'), 401);
});
