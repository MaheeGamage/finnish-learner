// Checks the posts themselves, so a mistake in a hand-written file fails here and not in the feed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parsePost } from './parsePost.ts';
import { countWords } from './splitText.ts';
import { LEVELS, MAX_POST_WORDS } from './types.ts';

const dir = new URL('../../../../public/content/finnish-feed/', import.meta.url);
const posts = fs
  .readdirSync(dir)
  .map((name) => parsePost(name.replace(/\.md$/, ''), fs.readFileSync(new URL(name, dir), 'utf8')));

test('every post is short and has a question with distinct options', () => {
  for (const { id, text, question } of posts) {
    assert.ok(countWords(text) <= MAX_POST_WORDS, `${id} has ${countWords(text)} words`);
    assert.ok(question, `${id} has no question`);
    assert.equal(new Set(question.options).size, question.options.length, `${id} repeats an option`);
  }
});

test('every level has posts', () => {
  for (const level of LEVELS) assert.ok(posts.some((p) => p.level === level), level);
});

test('a bad file is rejected with its name', () => {
  assert.throws(() => parsePost('x', '---\nauthor: A\nemoji: B\nlevel: C2\n---\nHei'), /"x": level must be/);
  assert.throws(() => parsePost('x', '---\nauthor: A\nemoji: B\nlevel: A1\nquestion: Q\n---\nHei'), /two options/);
});
