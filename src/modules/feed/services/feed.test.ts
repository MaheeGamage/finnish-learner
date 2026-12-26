import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCheck, GAP } from './checks.ts';
import { buildCards, pickPosts, repickAfter, shiftLevel } from './batch.ts';
import { DEFAULT_PROGRESS, parseProgress } from '../storage.ts';
import type { Level, Post } from '../../content/posts/types.ts';
import type { QuizCard } from '../../vocab-test/types.ts';

const post = (id: string, level: Level = 'A1', text = 'Liisa lukee kirjaa puistossa.'): Post => ({
  id, level, text, author: 'Liisa', emoji: '📖',
});
const ids = (posts: { id: string }[]) => posts.map((p) => p.id).join(' ');
const review = (rowNumber: number): QuizCard => ({
  direction: 'fi-en',
  item: { rowNumber, finnish: 'koira', translation: 'dog', example: null, lastTested: null, intervalSeconds: null },
});

test('a written question keeps its first option as the answer, whatever the display order', () => {
  const check = buildCheck({ ...post('a'), question: { lang: 'en', prompt: 'Who?', options: ['Liisa', 'Mikko', 'Jari'] } }, []);
  assert.equal(check?.answer, 'Liisa');
  assert.deepEqual([...check!.options].sort(), ['Jari', 'Liisa', 'Mikko']);
});

test('the right answer is not always in the same place', () => {
  const places = new Set(
    Array.from({ length: 20 }, (_, i) => {
      const check = buildCheck({ ...post(`p${i}`), question: { lang: 'en', prompt: '?', options: ['x', 'y', 'z'] } }, []);
      return check!.options.indexOf('x');
    }),
  );
  assert.equal(places.size, 3);
});

test('a gap check removes a word of the post, and only the answer was in the post', () => {
  const target = post('a');
  const pool = [target, post('b', 'A1', 'Mikko juo kahvia kotona. Koira nukkuu sohvalla.')];
  const check = buildCheck(target, pool)!;
  assert.ok(check.sentence!.includes(GAP));
  assert.equal(check.sentence!.replace(GAP, check.answer), target.text);
  assert.deepEqual(check.options.filter((o) => target.text.includes(o)), [check.answer]);
  assert.equal(check.options.length, 3);
  assert.deepEqual(buildCheck(target, pool), check, 'same check every time');
});

test('the gap is a whole word, not part of a longer one', () => {
  const target = post('a', 'A1', 'Talossa on kissanruokaa. Se on kissa.');
  for (let i = 0; i < 10; i++) {
    const check = buildCheck({ ...target, id: `t${i}` }, [post('b', 'A1', 'Mikko juo kahvia kotona.')])!;
    if (check.answer === 'kissa') assert.equal(check.sentence, `Se on ${GAP}.`);
  }
});

test('no check when there are too few words to choose from', () => {
  assert.equal(buildCheck(post('a'), [post('a')]), null);
});

test('levels shift by one and stop at the ends', () => {
  assert.equal(shiftLevel('A1', 1), 'A2');
  assert.equal(shiftLevel('A1', -1), null);
  assert.equal(shiftLevel('B1', 1), null);
});

test('posts come from the chosen level first, then the closest ones, skipping read posts', () => {
  const posts = [post('e1', 'A1'), post('h1', 'B1'), post('m1', 'A2'), post('m2', 'A2'), post('m3', 'A2')];
  assert.equal(ids(pickPosts(posts, 'A2', new Set(['m1']), 4)), 'm2 m3 h1 e1');
  assert.equal(ids(pickPosts(posts, 'A1', new Set(), 2)), 'e1 m1');
});

test('changing level replaces what is ahead and keeps what is read', () => {
  const posts = [...['a', 'b', 'c', 'd'].map((id) => post(id)), post('x', 'A2'), post('y', 'A2'), post('z', 'A2')];
  const next = repickAfter(posts.slice(0, 4), 'b', posts, 'A2', new Set(['a', 'b', 'd']));
  assert.equal(ids(next), 'a b d x');
});

test('cards alternate post and check, with a review after every second post and a finish line', () => {
  const check = { prompt: '?', promptLang: 'en' as const, options: ['x'], answer: 'x' };
  const cards = buildCards(['a', 'b', 'c'].map((id) => post(id)), (p) => (p.id === 'c' ? null : check), [review(7), review(8)]);
  assert.equal(ids(cards), 'a check:a b check:b review:7 c finish');
});

test('stored progress survives bad data field by field', () => {
  assert.deepEqual(parseProgress(null), DEFAULT_PROGRESS);
  assert.deepEqual(parseProgress('{oops'), DEFAULT_PROGRESS);
  assert.deepEqual(parseProgress('{"level":"A2","layout":"cube","done":["a",3]}'), {
    level: 'A2', layout: 'scroll', done: ['a'],
  });
});
