import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../testing/appImports.mjs';
import { google } from '../../../testing/fakeGoogle.mjs';
import type { Progress, StoryResponse } from '../../../modules/story/types.ts';

process.env.AUTH_GOOGLE_ID ??= 'test';
process.env.AUTH_GOOGLE_SECRET ??= 'test';
const { GET } = await import('./route.ts');
const { POST } = await import('./progress/route.ts');
const { GET: getWords } = await import('../vocab/route.ts');

const headers = { 'x-vocab-sheet-id': 'sheet-1' };
const open = async () => {
  const response = await GET(new Request('http://localhost/api/story', { headers }));
  return { status: response.status, ...((await response.json()) as StoryResponse) };
};
const save = async (rowNumber: unknown, text: unknown, progress: Progress | string | object) => {
  const body = JSON.stringify({ rowNumber, text, progress });
  return (await POST(new Request('http://localhost/api/story/progress', { method: 'POST', headers, body }))).status;
};

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.rows = [['Finnish', 'Translation', 'Last Tested', 'Review Interval'], ['kissa', 'cat']];
  google.tabs = {
    Feed: [
      ['Story', 'Title', 'Text', 'Read'],
      ['Metsä', 'Osa 1', 'Yksi.', '2026-12-29'],
      ['Metsä', 'Osa 2', 'Kaksi.', '2 of 4'],
      ['Metsä', 'Osa 3', 'Kolme.'],
      ['Metsä', 'Osa 4', 'Neljä.'],
    ],
  };
});

test('the feed opens at the first unread part, with the place in it', async () => {
  const { upNext, caughtUp } = await open();
  assert.equal(caughtUp, false);
  assert.deepEqual(upNext.map((part) => part.title), ['Osa 2', 'Osa 3']);
  assert.deepEqual(upNext[0], { rowNumber: 3, story: 'Metsä', title: 'Osa 2', text: 'Kaksi.', place: 2, done: false });
});

test('reading saves only the Read cell of that part', async () => {
  const before = structuredClone(google.tabs.Feed);
  assert.equal(await save(3, 'Kaksi.', { card: 3, of: 4 }), 200);
  before[2][3] = '3 of 4';
  assert.deepEqual(google.tabs.Feed, before);

  assert.equal(await save(3, 'Kaksi.', 'done'), 200);
  assert.match(String(google.tabs.Feed[2][3]), /^\d{4}-\d\d-\d\dT/);
  assert.equal((await open()).upNext[0].title, 'Osa 3');
});

test('an older device can’t move the place back', async () => {
  assert.equal(await save(3, 'Kaksi.', { card: 1, of: 4 }), 200);
  assert.equal(google.tabs.Feed[2][3], '2 of 4');
});

test('a part that moved is found by its text, and a part that is gone changes nothing', async () => {
  google.tabs.Feed.splice(1, 0, ['Metsä', 'Alku', 'Nolla.', 'x']);
  assert.equal(await save(3, 'Kaksi.', 'done'), 200);
  assert.equal(google.tabs.Feed[2][3], '2026-12-29');
  assert.match(String(google.tabs.Feed[3][3]), /T/);

  const before = structuredClone(google.tabs.Feed);
  assert.equal(await save(3, 'Poistettu.', 'done'), 409);
  assert.deepEqual(google.tabs.Feed, before);
});

test('a tab with only a Text column is enough, and gets a Read column when needed', async () => {
  google.tabs.Feed = [['Text'], ['Yksi.'], ['Kaksi.']];
  assert.equal((await open()).upNext.length, 2);
  await save(2, 'Yksi.', { card: 1, of: 1 });
  assert.deepEqual(google.tabs.Feed, [['Text', 'Read'], ['Yksi.', '1 of 1'], ['Kaksi.']]);
});

test('no tab, an empty tab and a finished story are told apart', async () => {
  google.tabs.Feed = google.tabs.Feed.slice(0, 2);
  assert.deepEqual(await open(), { status: 200, upNext: [], caughtUp: true });
  google.tabs.Feed = [];
  assert.deepEqual(await open(), { status: 200, upNext: [], caughtUp: false });
  google.tabs = {};
  assert.deepEqual(await open(), { status: 200, upNext: [], caughtUp: false });
});

test('the words are never looked for in the Feed tab', async () => {
  google.title = 'Sanat'; // the Feed tab comes first in this sheet
  const response = await getWords(new Request('http://localhost/api/vocab', { headers }));
  const { items } = (await response.json()) as { items: { word: string }[] };
  assert.deepEqual(items.map(({ word }) => word), ['kissa']);
  google.title = 'Vocabulary';
});

test('bad requests, signed-out readers and unreachable sheets are reported', async () => {
  for (const progress of ['almost', {}, { card: 0, of: 3 }, { card: 4, of: 3 }]) {
    assert.equal(await save(3, 'Kaksi.', progress), 400);
  }
  assert.equal(await save('3', 'Kaksi.', 'done'), 400);
  assert.equal(await save(3, undefined, 'done'), 400);
  google.id = 'deleted';
  assert.equal((await open()).status, 502);
  google.signedIn = false;
  assert.equal((await open()).status, 401);
  assert.equal(await save(3, 'Kaksi.', 'done'), 401);
});
