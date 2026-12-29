import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLinkedText } from './linkedText.ts';

const BASE = 'https://example.com/';
const STORY = 'Hyvää päivää!\n\n  Äiti & isä: 100 % + 1 = #hauska?';

test('parseLinkedText reads encoded text exactly, from ? and from #', () => {
  for (const mark of ['?', '#']) {
    assert.deepEqual(parseLinkedText(`${BASE}${mark}text=${encodeURIComponent(STORY)}`), {
      text: STORY,
      urlWithoutText: '/',
    });
  }
});

test('parseLinkedText accepts hand-typed links', () => {
  assert.equal(parseLinkedText(`${BASE}?text=Hyvää päivää`)?.text, 'Hyvää päivää');
  assert.equal(parseLinkedText(`${BASE}#text=Minä+olen täällä`)?.text, 'Minä olen täällä');
  assert.equal(parseLinkedText(`${BASE}#text=100 % varma`)?.text, '100 % varma');
});

test('parseLinkedText keeps the rest of the address', () => {
  assert.equal(parseLinkedText(`${BASE}?a=1&text=Moi#top`)?.urlWithoutText, '/?a=1#top');
});

test('parseLinkedText ignores addresses without text', () => {
  for (const url of [BASE, `${BASE}?text=`, `${BASE}#text=%20%0A`, `${BASE}?a=1#text`]) {
    assert.equal(parseLinkedText(url), null, url);
  }
});
