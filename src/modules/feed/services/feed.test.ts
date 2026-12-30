import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCheck, GAP } from './checks.ts';
import { adaptLevel } from './adaptLevel.ts';
import { DEFAULT_PREFERENCES, parsePreferences } from '../preferences.ts';
import { buildCards, pickPosts, repickAfter, shiftLevel } from './batch.ts';
import { buildPartCards, resumeAt } from './partCards.ts';
import { DEFAULT_PROGRESS, parseProgress } from '../storage.ts';
import type { Level, Post } from '../../content/posts/types.ts';
import type { StoryPart } from '../../story/types.ts';
import type { WordQuestion } from '../../vocab-test/questions/types.ts';
import type { WordQuiz } from '../types.ts';

const post = (id: string, level: Level = 'A1', text = 'Liisa lukee kirjaa puistossa.'): Post => ({
  id, level, text, kind: 'written', author: 'Liisa', emoji: '📖',
});
const ids = (posts: { id: string }[]) => posts.map((p) => p.id).join(' ');
const question: WordQuestion = {
  kind: 'type', cue: 'dog', options: [], answer: 'koira',
  item: { rowNumber: 2, finnish: 'koira', translation: 'dog', example: null, lastTested: null, intervalSeconds: null },
};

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

test('questions follow each post in the chosen rhythm, then comes the finish line', () => {
  const check = { prompt: '?', promptLang: 'en' as const, options: ['x'], answer: 'x' };
  const cards = (quiz: WordQuiz, postChecks: 0 | 1 | 2, wordsPerPost: 0 | 1 | 2) =>
    ids(buildCards(['a', 'b'].map((id) => post(id)), () => check, quiz, { postChecks, wordsPerPost }));
  const ready = (count: number): WordQuiz => ({ status: 'ready', questions: Array(count).fill(question) });

  assert.equal(cards(ready(4), 0, 2), 'a question:0 question:1 b question:2 question:3 finish');
  assert.equal(cards(ready(2), 1, 1), 'a check:a question:0 b check:b question:1 finish');
  assert.equal(cards(ready(1), 2, 1), 'a question:0 b check:b finish', 'fewer words than places');
  assert.equal(cards({ status: 'loading' }, 0, 1), 'a question:0 b question:1 finish', 'places are held while loading');
  assert.equal(cards({ status: 'none', reason: 'no-sheet' }, 0, 2), 'a notice b finish', 'said once, not after every post');
  assert.equal(cards({ status: 'off' }, 0, 0), 'a b finish');
});

test('the level follows results: up when easy, down when hard, unchanged otherwise', () => {
  const set = { right: 5, answered: 5, posts: 5, lookups: 2 };
  assert.equal(adaptLevel('A1', set), 'A2');
  assert.equal(adaptLevel('A1', { ...set, lookups: 12 }), 'A1', 'all right, but needed many words');
  assert.equal(adaptLevel('A2', { ...set, right: 3 }), 'A2');
  assert.equal(adaptLevel('A2', { ...set, right: 2 }), 'A1');
  assert.equal(adaptLevel('A2', { ...set, right: 0, answered: 2 }), 'A2', 'too few answers to judge');
  assert.equal(adaptLevel('B1', set), 'B1');
  assert.equal(adaptLevel('A1', { ...set, right: 0 }), 'A1');
});

test('stored preferences are checked field by field', () => {
  assert.equal(parsePreferences('x'), null);
  assert.deepEqual(parsePreferences({}), DEFAULT_PREFERENCES);
  assert.deepEqual(parsePreferences({ layout: 'steps', setSize: 400, wordsPerPost: 0, questionKinds: ['type', 7], kinds: ['news', 'spam'] }), {
    ...DEFAULT_PREFERENCES, layout: 'steps', wordsPerPost: 0, questionKinds: ['type'], kinds: ['news'],
  });
  assert.deepEqual(parsePreferences({ kinds: [] })?.kinds, DEFAULT_PREFERENCES.kinds, 'never no posts at all');
});

test('stored progress survives bad data field by field', () => {
  assert.deepEqual(parseProgress(null), DEFAULT_PROGRESS);
  assert.deepEqual(parseProgress('{oops'), DEFAULT_PROGRESS);
  assert.deepEqual(parseProgress('{"level":"A2","done":["a",3]}'), { level: 'A2', done: ['a'] });
  assert.deepEqual(parseProgress('{"level":"C9","done":["a"]}'), { level: 'A1', done: ['a'] });
});

const storyPart = (text: string, place = 0): StoryPart => ({ rowNumber: 5, story: 'Metsä', title: 'Osa 1', text, place, done: false });
const STORY = `${'Matti kävelee metsässä koko päivän. '.repeat(16)}
? Missä Matti kävelee? | metsässä | kotona
Sitten hän nukkuu.`;

test('a story part is cut into short cards, each question after its text, own words last', () => {
  const cards = buildPartCards(storyPart(STORY), { status: 'ready', questions: [question] }, 5);
  assert.equal(ids(cards), 'part:5:1 part:5:2 check:5:1 part:5:3 question:0 finish');
  const badges = cards.flatMap((card) => (card.kind === 'story' ? [card.piece.badge] : []));
  assert.deepEqual(badges, ['1 of 3', '2 of 3', '3 of 3']);
});

test('a note in brackets is never cut in two', () => {
  const note = '(He is lost. Nobody knows. It gets dark!)';
  const cards = buildPartCards(storyPart(`${'Matti kävelee metsässä nyt. '.repeat(11)}\n${note}`), { status: 'off' }, 0);
  assert.ok(cards.some((card) => card.kind === 'story' && card.piece.text.split('\n').includes(note)));
});

test('a part opens at the card reached last time', () => {
  const at = (place: number) => {
    const part = storyPart(STORY, place);
    return resumeAt(part, buildPartCards(part, { status: 'off' }, 0));
  };
  assert.equal(at(0), undefined);
  assert.equal(at(1), undefined);
  assert.equal(at(2), 'part:5:2');
  assert.equal(at(9), 'part:5:3', 'the text became shorter since');
});
