// What someone already using the Test page depends on: their browser's saved settings, their sheet's
// columns, and how grades schedule words. Runs the real client, API routes and scheduling against a
// fake sheet. If one of these fails, the change would break the quiz for that person: keep the old
// behaviour working rather than updating the expected value. See decision 005.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../testing/appImports.mjs';
import { google } from '../../testing/fakeGoogle.mjs';

const DAY = 86_400;
const HOUR = 3_600;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY * 1000).toISOString();

// Written out, not imported: these are the names already in people's browsers.
const browser: Record<string, string> = {
  finnish_vocab_spreadsheet_id: 'sheet-1',
  srs_tuning: JSON.stringify({
    firstReview: { again: 60, hard: 300, good: 6 * HOUR, easy: DAY },
    multiplier: { again: 0, hard: 1.2, good: 2.2, easy: 3 },
    knownThresholdSeconds: 5 * DAY,
    sessionSize: 3,
    recognitionRatio: 1,
  }),
};

const g = globalThis as Record<string, unknown>;
g.window = globalThis;
g.localStorage = { getItem: (key: string) => browser[key] ?? null };

const session = await import('../../app/api/quiz/session/route.ts');
const result = await import('../../app/api/quiz/result/route.ts');
g.fetch = async (path: string, init: RequestInit) => {
  const request = new Request(`http://localhost${path}`, init);
  if (path === '/api/quiz/session') return session.GET(request);
  if (path === '/api/quiz/result') return result.POST(request);
  throw new Error(`Unexpected request to ${path}`);
};

const { useClientConfigStore } = await import('../../config/config.client.ts');
await useClientConfigStore.getState().init();
const { fetchQuizSession, submitQuizResult } = await import('./client.ts');

const HEADERS = ['Notes', 'Finnish', 'Status', 'Translation', 'Review Interval', 'Example', 'Last Tested'];

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.title = 'Vocabulary';
  google.rows = [
    [...HEADERS],
    ['mine', 'talo', 'Learning', 'house', DAY, 'Talo on iso.', daysAgo(2)],
    ['mine', 'koira', 'New', 'dog'],
  ];
});

async function cards() {
  const response = await fetchQuizSession();
  assert.ok(response.ok, 'the quiz should load');
  return response.cards;
}

test('a sheet with its own column order and extra columns gives quiz cards', async () => {
  const items = (await cards()).map((card) => card.item).sort((a, b) => a.rowNumber - b.rowNumber);
  assert.deepEqual(items, [
    {
      rowNumber: 2,
      finnish: 'talo',
      translation: 'house',
      example: 'Talo on iso.',
      lastTested: google.rows[1][6],
      intervalSeconds: DAY,
    },
    {
      rowNumber: 3,
      finnish: 'koira',
      translation: 'dog',
      example: null,
      lastTested: null,
      intervalSeconds: null,
    },
  ]);
});

test('a sheet with only Finnish and Translation works and gains the two app columns', async () => {
  google.rows = [['Finnish', 'Translation'], ['talo', 'house']];
  assert.equal((await cards()).length, 1);
  assert.deepEqual(google.rows, [
    ['Finnish', 'Translation', 'Last Tested', 'Review Interval'],
    ['talo', 'house'],
  ]);
});

test('grading changes only Last Tested and Review Interval of that word', async () => {
  const before = structuredClone(google.rows);
  const lastTested = String(google.rows[1][6]);
  assert.equal((await submitQuizResult(2, lastTested, DAY, 'good')).ok, true);

  const saved = google.rows[1];
  assert.ok(Date.now() - Date.parse(String(saved[6])) < 60_000, 'Last Tested should be now');
  assert.equal(new Date(String(saved[6])).toISOString(), saved[6], 'Last Tested should be ISO text');
  before[1][4] = Math.round(DAY * 2.2);
  before[1][6] = saved[6];
  assert.deepEqual(google.rows, before);
});

test('grades schedule words with the pace saved in the browser', async () => {
  const intervalAfter = async (previous: number | null, grade: 'again' | 'hard' | 'good' | 'easy') =>
    (await submitQuizResult(2, previous === null ? null : daysAgo(2), previous, grade)).state
      ?.intervalSeconds;

  assert.equal(await intervalAfter(null, 'again'), 60);
  assert.equal(await intervalAfter(null, 'hard'), 300);
  assert.equal(await intervalAfter(null, 'good'), 6 * HOUR);
  assert.equal(await intervalAfter(null, 'easy'), DAY);
  assert.equal(await intervalAfter(1000, 'again'), 60);
  assert.equal(await intervalAfter(1000, 'hard'), 1200);
  assert.equal(await intervalAfter(1000, 'good'), 2200);
  assert.equal(await intervalAfter(1000, 'easy'), 3000);
});

test('the saved session size and question direction are used', async () => {
  for (let i = 0; i < 10; i++) google.rows.push(['', `sana${i}`, '', `word${i}`]);
  const picked = await cards();
  assert.equal(picked.length, 3);
  assert.equal(new Set(picked.map((card) => card.item.rowNumber)).size, 3);
  assert.ok(picked.every((card) => card.direction === 'fi-en'));
});

test('a word that is not due yet stays out of the quiz', async () => {
  google.rows[1][6] = new Date().toISOString();
  assert.deepEqual((await cards()).map((card) => card.item.finnish), ['koira']);
});

test('signed out and failed saves are reported, not hidden', async () => {
  google.signedIn = false;
  assert.deepEqual(await fetchQuizSession(), { ok: false, reason: 'unauthenticated' });

  google.signedIn = true;
  google.id = 'deleted';
  assert.deepEqual(await submitQuizResult(2, null, null, 'good'), { ok: false });
});
