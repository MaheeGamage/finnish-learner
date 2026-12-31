import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeWords } from './mergeWords.ts';
import { buildCheck, GAP } from './checks.ts';
import { adaptLevel } from './adaptLevel.ts';
import { DEFAULT_PREFERENCES, parsePreferences } from '../preferences.ts';
import { buildCards, buildSheetCards, pickPosts, repickAfter, shiftLevel, sourceOf } from './batch.ts';
import { DEFAULT_PROGRESS, parseProgress } from '../storage.ts';
import type { Level, Post } from '../../content/posts/types.ts';
import type { WordQuestion } from '../../vocab-test/questions/types.ts';
import type { AnkiItem, FeedItem } from '../../sheet-feed/types.ts';
import type { QuizCard } from '../../vocab-test/types.ts';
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

const ready = (count: number): WordQuiz => ({ status: 'ready', named: [], exercises: Array(count).fill({ kind: 'question', question }) });

test('words and questions follow each post in the chosen rhythm, then comes the finish line', () => {
  const check = { prompt: '?', promptLang: 'en' as const, options: ['x'], answer: 'x' };
  const cards = (quiz: WordQuiz, postChecks: 0 | 1 | 2, wordsPerPost: number) =>
    ids(buildCards([post('a'), post('b')], () => check, quiz, { postChecks, wordsPerPost }));

  assert.equal(cards(ready(2), 0, 1), 'a word:0 b word:1 finish');
  assert.equal(cards(ready(4), 1, 2), 'a check:a word:0 word:1 b check:b word:2 word:3 finish');
  assert.equal(cards(ready(1), 2, 1), 'a word:0 b check:b finish', 'fewer words than places');
  assert.equal(cards({ status: 'loading' }, 0, 1), 'a word:0 b word:1 finish', 'places are held while loading');
  assert.equal(cards({ status: 'none', reason: 'no-sheet' }, 0, 2), 'a notice b finish', 'said once, not after every post');
  assert.equal(cards({ status: 'off' }, 0, 0), 'a b finish');
});

const word = (finnish: string, rowNumber: number): QuizCard => ({
  direction: 'fi-en',
  item: { rowNumber, finnish, translation: 'x', example: null, lastTested: null, intervalSeconds: null },
});
const anki = (rowNumber: number, change: Partial<AnkiItem> = {}): FeedItem => ({
  kind: 'anki', rowNumber, id: 'anki', words: [], due: 1, answer: '', ...change,
});
const due = (...cards: QuizCard[]): WordQuiz => ({
  status: 'ready', named: [], exercises: cards.map((quizCard) => ({ kind: 'flashcard', quizCard })),
});

test('the sheet decides the order, and words go only where it says anki', () => {
  const items: FeedItem[] = [
    { kind: 'text', rowNumber: 2, id: 'm-1', story: 'Metsä', title: '', text: 'Yksi.' },
    { kind: 'quiz', rowNumber: 3, id: 'q-1', prompt: 'Montako?', lang: 'fi', options: ['yksi', 'kaksi', 'kolme'] },
    anki(5),
    { kind: 'text', rowNumber: 6, id: 'm-1', story: 'Metsä', title: '', text: 'Yksi.' },
    anki(7),
  ];
  const kinds = (quiz: WordQuiz) => buildSheetCards(items, quiz).map(({ kind }) => kind).join(' ');
  const [talo, kissa] = [word('talo', 2), word('kissa', 3)];
  assert.equal(ids(buildSheetCards(items, due(talo, kissa))), 'row:2 row:3 row:5 row:6 row:7 finish');
  assert.equal(kinds(due(talo, kissa)), 'text check flashcards text flashcards finish');
  assert.equal(kinds(due(talo)), 'text check flashcards text finish', 'only one word is due');
  assert.equal(kinds({ status: 'loading' }), 'text check loading text loading finish');
  assert.equal(kinds({ status: 'none', reason: 'empty' }), 'text check notice text finish');

  const quizCard = buildSheetCards(items, { status: 'off' })[1];
  assert.ok(quizCard.kind === 'check');
  assert.equal(quizCard.check.answer, 'yksi');
  assert.deepEqual([...quizCard.check.options].sort(), ['kaksi', 'kolme', 'yksi']);
});

test('each anki row gets its own words, and says which ones are not in the sheet', () => {
  const [talo, kissa, juna] = [word('talo', 2), word('kissa', 3), word('juna', 4)];
  const quiz: WordQuiz = {
    ...(due(talo, kissa) as WordQuiz & { status: 'ready' }),
    named: [{ word: 'juna', card: juna }, { word: 'karhu', card: null }],
  };
  const rows = [anki(2, { due: 2 }), anki(3, { due: 0, words: ['karhu', 'juna'] }), anki(4, { due: 3 }), anki(5, { due: 0, words: ['karhu'] })];
  const cards = buildSheetCards(rows, quiz).flatMap((card) =>
    card.kind === 'flashcards' ? [[card.id, card.quizCards.map(({ item }) => item.finnish).join(), card.missing.join()]] : [],
  );
  assert.deepEqual(cards, [['row:2', 'talo,kissa', ''], ['row:3', 'juna', 'karhu'], ['row:5', '', 'karhu']]);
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
  assert.deepEqual(parsePreferences({ layout: 'steps', setSize: 400, wordsPerText: 0, questionKinds: ['type', 7], kinds: ['news', 'spam'] }), {
    ...DEFAULT_PREFERENCES, layout: 'steps', wordsPerText: 0, questionKinds: ['type'], kinds: ['news'],
  });
  assert.deepEqual(parsePreferences({ kinds: [] })?.kinds, DEFAULT_PREFERENCES.kinds, 'never no posts at all');
});

test('stored progress survives bad data field by field', () => {
  assert.deepEqual(parseProgress(null), DEFAULT_PROGRESS);
  assert.deepEqual(parseProgress('{oops'), DEFAULT_PROGRESS);
  assert.deepEqual(parseProgress('{"level":"A2","done":["a",3]}'), { level: 'A2', done: ['a'] });
  assert.deepEqual(parseProgress('{"level":"C9","done":["a"]}'), { level: 'A1', done: ['a'] });
});

test('a word tapped anywhere is traced back to its text or question', () => {
  const items: FeedItem[] = [
    { kind: 'text', rowNumber: 5, id: 'm-1', story: '', title: '', text: 'Yksi.' },
    { kind: 'quiz', rowNumber: 50, id: 'q-1', prompt: 'Montako?', lang: 'fi', options: ['yksi', 'kaksi'] },
  ];
  const cards = buildSheetCards(items, { status: 'off' });
  assert.equal(sourceOf('row:5:0', cards), 'm-1');
  assert.equal(sourceOf('row:50:prompt', cards), 'q-1');
  assert.equal(sourceOf('row:7:0', cards), '');
  assert.equal(sourceOf('a', buildCards([post('a')], () => null, { status: 'off' }, { postChecks: 0, wordsPerPost: 0 })), 'a');
});

test('looked-up words are listed once, where they come first', () => {
  const entry = (name: string, meaning: string) => ({ word: name, meaning });
  assert.deepEqual(
    mergeWords([entry('tuo', 'brings')], [entry('talo', 'house'), entry('tuo', 'that')]),
    [entry('tuo', 'brings'), entry('talo', 'house')],
  );
});
