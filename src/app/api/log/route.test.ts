import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../testing/appImports.mjs';
import { google } from '../../../testing/fakeGoogle.mjs';
import type { LogEntry } from '../../../modules/learning-log/types.ts';

process.env.AUTH_GOOGLE_ID ??= 'test';
process.env.AUTH_GOOGLE_SECRET ??= 'test';
const { GET, POST } = await import('./route.ts');

const HEADERS = ['Date', 'Type', 'Item', 'About', 'Answer', 'Result', 'Sentence'];
const headers = { 'x-vocab-sheet-id': 'sheet-1' };
const entry = (change: Partial<LogEntry> = {}): LogEntry => ({
  date: '2026-12-31T10:00:00.000Z', type: 'lookup', item: 'm-1', about: 'tuo', answer: 'brings', result: '', sentence: 'Äiti tuo teetä.', ...change,
});
const post = async (body: unknown) => {
  const response = await POST(new Request('http://localhost/api/log', { method: 'POST', headers, body: JSON.stringify(body) }));
  return { status: response.status, ...((await response.json()) as { logged?: boolean }) };
};
const lookups = async (since: string) => {
  const response = await GET(new Request(`http://localhost/api/log?since=${since}`, { headers }));
  return { status: response.status, ...((await response.json()) as { lookups?: { about: string; answer: string }[] }) };
};

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.title = 'Vocabulary';
  google.rows = [['Finnish', 'Translation'], ['kissa', 'cat']];
  google.tabs = { Log: [] };
});

test('an empty tab gets its headers, then rows are only added below', async () => {
  assert.deepEqual(await post({ entries: [entry()] }), { status: 200, logged: true });
  await post({ entries: [entry({ type: 'quiz', about: 'Kuka?', answer: 'Matti', result: 'wrong', sentence: '=SUM(1)' })] });
  assert.deepEqual(google.tabs.Log, [
    HEADERS,
    ['2026-12-31T10:00:00.000Z', 'lookup', 'm-1', 'tuo', 'brings', '', 'Äiti tuo teetä.'],
    ['2026-12-31T10:00:00.000Z', 'quiz', 'm-1', 'Kuka?', 'Matti', 'wrong', '=SUM(1)'],
  ]);
});

test('columns can be in any order, left out, or joined by others', async () => {
  google.tabs.Log = [['About', 'My notes', 'Type']];
  await post({ entries: [entry()] });
  assert.deepEqual(google.tabs.Log[1], ['tuo', '', 'lookup']);
});

test('a sheet without a Log tab is left as it is', async () => {
  google.tabs = {};
  const before = structuredClone(google.rows);
  assert.deepEqual(await post({ entries: [entry()] }), { status: 200, logged: false });
  assert.deepEqual([google.tabs, google.rows], [{}, before]);
  assert.deepEqual(await lookups('2026-12-31T00:00:00.000Z'), { status: 200, lookups: [] });
});

test('lookups come back newest first, each word once, without older ones or answers', async () => {
  await post({ entries: [
    entry({ date: '2026-12-30T23:59:00.000Z', about: 'vanha' }),
    entry({ about: 'tuo', answer: 'that' }),
    entry({ about: 'talo', answer: 'house' }),
    entry({ type: 'anki', about: 'kissa' }),
    entry({ about: 'tuo', answer: 'brings' }),
  ] });
  const result = await lookups('2026-12-31T00:00:00.000Z');
  assert.deepEqual(result.lookups?.map(({ about, answer }) => `${about}: ${answer}`), ['tuo: brings', 'talo: house']);
});

test('long texts are cut, and bad requests are refused', async () => {
  await post({ entries: [entry({ sentence: 'x'.repeat(5000) })] });
  assert.equal(String(google.tabs.Log[1][6]).length, 1000);
  for (const body of [null, {}, { entries: [] }, { entries: [entry({ date: 'today' })] }, { entries: [{ ...entry(), type: 'other' }] }, { entries: [{ ...entry(), about: 7 }] }, { entries: Array(101).fill(entry()) }]) {
    assert.equal((await post(body)).status, 400);
  }
  assert.equal((await lookups('yesterday')).status, 400);
  assert.equal(google.tabs.Log.length, 2);
  google.signedIn = false;
  assert.equal((await post({ entries: [entry()] })).status, 401);
  google.signedIn = true;
  google.id = 'deleted';
  assert.equal((await post({ entries: [entry()] })).status, 502);
});
