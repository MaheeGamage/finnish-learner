import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTextFromUrl } from './textFromUrl.ts';

const BASE = 'https://example.com/';
const STORY = 'Hyvää päivää!\n\n  Äiti & isä: 100 % + 1 = #hauska?';

test('parseTextFromUrl reads encoded text exactly, from ? and from #', () => {
  for (const mark of ['?', '#']) {
    assert.deepEqual(parseTextFromUrl(`${BASE}${mark}text=${encodeURIComponent(STORY)}`), {
      text: STORY,
      urlWithoutText: '/',
    });
  }
});

test('parseTextFromUrl accepts hand-typed links', () => {
  assert.equal(parseTextFromUrl(`${BASE}?text=Hyvää päivää`)?.text, 'Hyvää päivää');
  assert.equal(parseTextFromUrl(`${BASE}#text=Minä+olen täällä`)?.text, 'Minä olen täällä');
  assert.equal(parseTextFromUrl(`${BASE}#text=100 % varma`)?.text, '100 % varma');
});

test('parseTextFromUrl keeps the rest of the address', () => {
  assert.equal(parseTextFromUrl(`${BASE}?a=1&text=Moi#top`)?.urlWithoutText, '/?a=1#top');
});

test('parseTextFromUrl ignores addresses without text', () => {
  for (const url of [BASE, `${BASE}?text=`, `${BASE}#text=%20%0A`, `${BASE}?a=1#text`]) {
    assert.equal(parseTextFromUrl(url), null, url);
  }
});
