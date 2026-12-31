import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../../testing/appImports.mjs';
import { google } from '../../../../testing/fakeGoogle.mjs';
import type { WordQuestion } from '../../../../modules/vocab-test/questions/types.ts';

const { GET } = await import('./route.ts');

const ask = async (query = '') => {
  const response = await GET(
    new Request(`http://localhost/api/quiz/questions${query}`, { headers: { 'x-vocab-sheet-id': 'sheet-1' } }),
  );
  const body = (await response.json()) as { questions?: WordQuestion[] };
  return { status: response.status, questions: body.questions ?? [] };
};

beforeEach(() => {
  google.signedIn = true;
  google.id = 'sheet-1';
  google.rows = [
    ['Finnish', 'Translation', 'Last Tested', 'Review Interval'],
    ['kissa', 'cat'],
    ['koira', 'dog'],
    ['järvi', 'lake'],
    ['talvi', 'winter'],
    ['kahvi', 'coffee', new Date().toISOString(), 86_400],
  ];
});

test('questions are about the due words of the sheet, and asking changes nothing in it', async () => {
  const before = structuredClone(google.rows);
  const { questions } = await ask('?count=10');
  assert.deepEqual(questions.map(({ item }) => item.finnish).sort(), ['järvi', 'kissa', 'koira', 'talvi']);
  assert.deepEqual(google.rows, before);
});

test('the count and the kinds are followed', async () => {
  const { questions } = await ask('?count=2&kinds=type,nonsense');
  assert.deepEqual(questions.map(({ kind }) => kind), ['type', 'type']);
});

test('sentences for missing words come from the posts', async () => {
  const { questions } = await ask('?kinds=gap');
  const cat = questions.find(({ item }) => item.finnish === 'kissa');
  assert.match(cat?.cue ?? '', /_____/);
});

test('signed out and unreachable sheets are reported', async () => {
  google.signedIn = false;
  assert.equal((await ask()).status, 401);
  google.signedIn = true;
  google.id = 'deleted';
  assert.equal((await ask()).status, 502);
});
