import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNote, meaningIn, parseText } from './parseText.ts';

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
