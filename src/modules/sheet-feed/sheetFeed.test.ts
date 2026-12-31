import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNote, meaningIn, parseText } from './parseText.ts';
import { nextItems } from './nextItems.ts';
import { parseAnki } from './parseAnki.ts';
import { parseQuiz } from './parseQuiz.ts';
import type { FeedItem } from './types.ts';

const RAW = `Äiti tuo teetä. Tuo on Matti.

(Nobody knows that he is there.)
= tuo teetä: brings tea
= tuo: that
Matti ei näe karhua.
= ei näe: doesn’t see`;

test('meanings are taken out of the text, and the rest is kept as written', () => {
  const { text, meanings } = parseText(RAW);
  assert.equal(text, 'Äiti tuo teetä. Tuo on Matti.\n\n(Nobody knows that he is there.)\nMatti ei näe karhua.');
  assert.deepEqual(meanings[0], { phrase: 'tuo teetä', meaning: 'brings tea' });
  assert.equal(meanings.length, 3);
});

test('plain text is enough', () => {
  assert.deepEqual(parseText('Yksi.\r\n\r\nKaksi.'), { text: 'Yksi.\n\nKaksi.', meanings: [] });
});

test('a badly written meaning is left out, and the text still shows', () => {
  assert.deepEqual(parseText('Matti nukkuu.\n= nukkuu\n= : sleeps\n= nukkuu:'), { text: 'Matti nukkuu.', meanings: [] });
});

test('a word shows what it means in its own sentence', () => {
  const { meanings } = parseText(RAW);
  assert.equal(meaningIn(meanings, 'tuo', 'Äiti tuo teetä.')?.meaning, 'brings tea');
  assert.equal(meaningIn(meanings, 'Tuo', 'Tuo on Matti.')?.meaning, 'that');
  assert.equal(meaningIn(meanings, 'näe', 'Matti ei näe karhua.')?.meaning, 'doesn’t see');
  assert.equal(meaningIn(meanings, 'karhua', 'Matti ei näe karhua.'), null);
});

test('only a whole paragraph in brackets is a note', () => {
  assert.ok(isNote('(He is lost. Really!)'));
  assert.ok(!isNote('Matti (7) nukkuu.'));
});

test('a question needs a right answer, a wrong one, and options that differ', () => {
  assert.deepEqual(parseQuiz('Kuka tuo teetä?', 'Äiti', ['Matti', '', 'karhu']), {
    prompt: 'Kuka tuo teetä?', lang: 'fi', options: ['Äiti', 'Matti', 'karhu'],
  });
  assert.equal(parseQuiz('Who brings tea?', 'Mother', ['Matti'])?.lang, 'en');
  for (const [prompt, right, wrong] of [['', 'a', ['b']], ['Kuka?', '', ['b']], ['Kuka?', 'a', ['']], ['Kuka?', 'a', ['a']]] as const) {
    assert.equal(parseQuiz(prompt, right, [...wrong]), null);
  }
});

test('a set ends before the next text, so what follows a text stays with it', () => {
  const kinds = (names: string) =>
    names.split(' ').map((kind, i) => ({ kind, id: kind, rowNumber: i + 2 }) as unknown as FeedItem);
  const next = (names: string, count: number) => nextItems(kinds(names), count).map(({ kind }) => kind).join(' ');
  assert.equal(next('quiz text quiz text anki quiz text quiz', 2), 'quiz text quiz text anki quiz');
  assert.equal(next('text quiz', 5), 'text quiz');
  assert.equal(next('anki anki', 1), 'anki anki');
  assert.equal(nextItems(kinds(Array(50).fill('anki').join(' ')), 5).length, 30);
});

test('an anki row asks for one word, a number of them, or the ones it names', () => {
  const read = (id: string, answer = '') => {
    const row = parseAnki(id, answer);
    return row && `${row.due} ${row.words.join('|')}`.trim();
  };
  assert.equal(read('anki'), '1');
  assert.equal(read('Anki 3'), '3');
  assert.equal(read('anki 500'), '20');
  assert.equal(read('anki: lahja,  kaula ; Lahja,'), '0 lahja|kaula');
  assert.equal(read('anki:olla poissa'), '0 olla poissa');
  for (const other of ['anki-1', 'ankis', 'anki:', 'hp1-05-1', 'my anki']) assert.equal(read(other), null, other);
});

test('words graded before are left out, also when the cell has more than the word', () => {
  assert.deepEqual(parseAnki('anki: lahja, kaula', 'Lahja: again')?.words, ['kaula']);
  assert.deepEqual(parseAnki('anki: mennä, kaula', 'mennä, kulkea: good')?.words, ['kaula']);
  assert.equal(parseAnki('anki 3', 'talo: good, mennä, kulkea: easy')?.due, 1);
  assert.equal(parseAnki('anki', 'something else')?.due, 1);
});
