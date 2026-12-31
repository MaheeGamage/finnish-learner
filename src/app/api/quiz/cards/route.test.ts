import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../../testing/appImports.mjs';
import { google } from '../../../../testing/fakeGoogle.mjs';
import type { QuizCardsResponse } from '../../../../modules/vocab-test/types.ts';

const { GET } = await import('./route.ts');
const { createIntervalMechanism } = await import('../../../../modules/vocab-test/mechanisms/IntervalMechanism.ts');

const DAY = 86_400;
const ago = (seconds: number) => new Date(Date.now() - seconds * 1000).toISOString();
const cards = async (query: string) => {
  const response = await GET(new Request(`http://localhost/api/quiz/cards?${query}`, { headers: { 'x-vocab-sheet-id': 'sheet-1' } }));
  return { status: response.status, ...((await response.json()) as QuizCardsResponse) };
};

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.title = 'Vocabulary';
  google.rows = [
    ['Finnish', 'Translation', 'Last Tested', 'Review Interval'],
    ['talo', 'house', ago(60), DAY], // not due
    ['mennä, kulkea', 'to go'],
    ['kissa', 'cat'],
    ['juna', 'train', ago(2 * DAY), DAY],
  ];
});

test('words are found by name, due or not, and the missing ones are told', async () => {
  const before = structuredClone(google.rows);
  const { named, due } = await cards('word=Talo&word=karhu&word=kulkea');
  assert.deepEqual(named.map(({ word, card }) => [word, card?.item.finnish]), [
    ['Talo', 'talo'], ['karhu', undefined], ['kulkea', 'mennä, kulkea'],
  ]);
  assert.deepEqual(due, []);
  assert.deepEqual(google.rows, before);
});

test('the others are due, and never a word that was named', async () => {
  const { due } = await cards('word=kissa&due=5');
  assert.deepEqual(due.map(({ item }) => item.finnish).sort(), ['juna', 'mennä, kulkea']);
  assert.equal((await cards('due=1')).due.length, 1);
});

test('a word tested before it is due grows only by the time it was remembered', () => {
  const mechanism = createIntervalMechanism();
  const now = new Date();
  const after = (elapsed: number, grade: 'again' | 'hard' | 'good' | 'easy') =>
    mechanism.grade(
      { rowNumber: 2, finnish: '', translation: '', example: null, lastTested: ago(elapsed), intervalSeconds: 10 * DAY },
      grade,
      now,
    ).intervalSeconds;
  assert.equal(after(60, 'good'), 10 * DAY, 'a minute later: nothing gained');
  assert.ok(Math.abs(after(8 * DAY, 'good') - 20 * DAY) < 5, 'almost due: 8 days remembered');
  assert.equal(after(11 * DAY, 'good'), 25 * DAY, 'due: as before');
  assert.equal(after(60, 'again'), 60, 'forgotten is forgotten');
});

test('bad requests, signed-out readers and unreachable sheets are reported', async () => {
  for (const query of ['due=-1', 'due=1.5', 'due=1000', `${'word=a&'.repeat(101)}due=0`]) assert.equal((await cards(query)).status, 400);
  google.id = 'deleted';
  assert.equal((await cards('due=1')).status, 502);
  google.signedIn = false;
  assert.equal((await cards('due=1')).status, 401);
});
