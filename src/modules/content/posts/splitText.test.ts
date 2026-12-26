import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWords, splitText } from './splitText.ts';

test('a short text stays one part', () => {
  assert.deepEqual(splitText('Liisa lukee. Hän hymyilee.'), ['Liisa lukee. Hän hymyilee.']);
});

test('parts end at sentence ends and stay within the limit', () => {
  const parts = splitText('Yksi kaksi kolme. Neljä viisi. Kuusi seitsemän kahdeksan!', 5);
  assert.deepEqual(parts, ['Yksi kaksi kolme. Neljä viisi.', 'Kuusi seitsemän kahdeksan!']);
});

test('a sentence longer than the limit is kept whole', () => {
  assert.deepEqual(splitText('Yksi kaksi kolme neljä. Viisi.', 2), ['Yksi kaksi kolme neljä.', 'Viisi.']);
});

test('no words are lost or reordered', () => {
  const text = 'Hei! Mitä kuuluu? ”Hyvää.” Se on hauskaa.\nNiin on.';
  assert.equal(splitText(text, 3).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '));
});

test('dates are not sentence ends', () => {
  assert.deepEqual(splitText('Juhla on 6. joulukuuta. Tule!', 4), ['Juhla on 6. joulukuuta.', 'Tule!']);
});

test('dialogue keeps its lines, and lines without words are dropped', () => {
  assert.deepEqual(splitText('-----\n– Hei!\n\n– Moi!'), ['– Hei!\n– Moi!']);
});

test('a new section starts a new part, unless the part so far is short', () => {
  assert.deepEqual(splitText('Yksi kaksi kolme.\n\nNeljä viisi.', 6), ['Yksi kaksi kolme.', 'Neljä viisi.']);
  assert.deepEqual(splitText('Yksi kaksi.\n\nNeljä viisi.', 6), ['Yksi kaksi.\nNeljä viisi.']);
});

test('dashes are not counted as words', () => {
  assert.equal(countWords('– Hei, 6 omenaa – kiitos!'), 4);
});
