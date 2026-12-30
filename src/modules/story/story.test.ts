import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNote, meaningIn, parsePart } from './parsePart.ts';
import { formatReadCell, isAhead, parseReadCell } from './readCell.ts';

const PART = `Matti asuu metsässä.
Äiti tuo teetä.

(Nobody knows that he is there.)
= tuo teetä: brings tea
= tuo: that
? Mitä äiti tuo? | teetä | kahvia | leipää
? What does nobody know? | Where he is | His name

Matti ei näe karhua.
= ei näe: doesn’t see`;

test('questions come after the text they are about, with the first option as the answer', () => {
  const [first, second, ...rest] = parsePart(PART);
  assert.equal(rest.length, 0);
  assert.equal(first.text, 'Matti asuu metsässä.\nÄiti tuo teetä.\n\n(Nobody knows that he is there.)');
  assert.deepEqual(first.questions, [
    { lang: 'fi', prompt: 'Mitä äiti tuo?', options: ['teetä', 'kahvia', 'leipää'] },
    { lang: 'en', prompt: 'What does nobody know?', options: ['Where he is', 'His name'] },
  ]);
  assert.equal(second.text, 'Matti ei näe karhua.');
  assert.deepEqual(second.questions, []);
});

test('plain text without any marks is a part too', () => {
  assert.deepEqual(parsePart('Yksi.\r\n\r\nKaksi.'), [{ text: 'Yksi.\n\nKaksi.', meanings: [], questions: [] }]);
});

test('badly written questions and meanings are left out, and the story still shows', () => {
  const [section] = parsePart('Matti nukkuu.\n? Kuka? | Matti\n? Kuka? | Matti | Matti\n?\n= nukkuu\n= : sleeps');
  assert.deepEqual(section, { text: 'Matti nukkuu.', meanings: [], questions: [] });
});

test('a word shows what it means in its own sentence', () => {
  const [first, second] = parsePart(PART);
  assert.equal(meaningIn(first.meanings, 'tuo', 'Äiti tuo teetä.')?.meaning, 'brings tea');
  assert.equal(meaningIn(first.meanings, 'Tuo', 'Tuo on Matti.')?.meaning, 'that');
  assert.equal(meaningIn(second.meanings, 'näe', 'Matti ei näe karhua.')?.meaning, 'doesn’t see');
  assert.equal(meaningIn(second.meanings, 'karhua', 'Matti ei näe karhua.'), null);
});

test('only a whole paragraph in brackets is a note', () => {
  assert.ok(isNote('(He is lost. Really!)'));
  assert.ok(!isNote('Matti (7) nukkuu.'));
});

test('the Read cell keeps the place, and any other text means finished', () => {
  assert.deepEqual(parseReadCell(''), { place: 0, done: false });
  assert.deepEqual(parseReadCell(formatReadCell({ card: 3, of: 6 }, new Date())), { place: 3, done: false });
  assert.deepEqual(parseReadCell(formatReadCell('done', new Date())), { place: 0, done: true });
  assert.ok(parseReadCell('30.12.2026').done, 'a date typed by hand');
});

test('progress only moves forward', () => {
  assert.ok(isAhead({ card: 1, of: 6 }, ''));
  assert.ok(isAhead({ card: 4, of: 6 }, '3 of 6'));
  assert.ok(!isAhead({ card: 2, of: 6 }, '3 of 6'));
  assert.ok(isAhead('done', '3 of 6'));
  assert.ok(!isAhead('done', '2026-12-30T10:00:00.000Z'), 'the first date is kept');
});
