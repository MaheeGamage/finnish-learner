import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestion, buildQuestions, type QuestionContext } from './buildQuestions.ts';
import { judgeAnswer } from './judgeAnswer.ts';
import { GAP, QUESTION_KINDS, type QuestionKind, type WordQuestion } from './types.ts';
import { isOneLetterOff, overlap } from './words.ts';
import type { KnowledgeItem } from '../types';

const DAY = 86_400;
let row = 1;
const word = (finnish: string, translation: string, extra: Partial<KnowledgeItem> = {}): KnowledgeItem => ({
  rowNumber: ++row, finnish, translation, example: null, lastTested: null, intervalSeconds: null, ...extra,
});
const known = (days: number) => ({ lastTested: '2026-01-01T00:00:00Z', intervalSeconds: days * DAY });

const talo = word('talo', 'house');
const pool = [talo, word('koira', 'dog'), word('kissa', 'cat'), word('järvi', 'lake'), word('valo', 'light'), word('lukea', 'to read')];
const context = (change: Partial<QuestionContext> = {}): QuestionContext => ({
  pool, sentences: [], kinds: QUESTION_KINDS, knownThresholdSeconds: 21 * DAY, ...change,
});
const only = (kind: QuestionKind, change: Partial<QuestionContext> = {}) => context({ kinds: [kind], ...change });
/** Random choices are made, so ask many times. */
const many = (item: KnowledgeItem, ctx: QuestionContext) => Array.from({ length: 60 }, () => buildQuestion(item, ctx));

test('choosing: the right answer once, among different wrong ones from the sheet', () => {
  for (const question of many(talo, only('meaning'))) {
    assert.equal(question?.cue, 'talo');
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes('house'));
  }
  const places = new Set(many(talo, only('word')).map((question) => question!.options.indexOf('talo')));
  assert.equal(places.size, 4, 'not always in the same place');
});

test('a word that means the same is never offered as a wrong option', () => {
  const twins = [...pool, word('koti', 'the house, home'), word('talon', 'House'), word('Talo (iso)', 'building')];
  for (const question of many(talo, only('word', { pool: twins }))) {
    assert.ok(!question!.options.some((option) => ['koti', 'talon', 'Talo (iso)'].includes(option)));
  }
});

test('wrong options look like the answer where the sheet allows it', () => {
  const phrase = word('minulla ei ole aikaa', 'I have no time for it');
  const more = [...pool, phrase, word('kirjoittaa', 'to write'), word('juosta', 'to run'), word('syödä', 'to eat')];
  for (const question of many(more[5], only('meaning', { pool: more }))) {
    assert.ok(question!.options.every((option) => option.startsWith('to ')));
  }
  for (const question of many(talo, only('word', { pool: more }))) assert.ok(!question!.options.includes(phrase.finnish));
});

test('a missing-word question uses a real sentence, with the whole word taken out', () => {
  const sentences = ['Talossa on kissa.', 'Uusi talo on järven rannalla.', 'Talo.'];
  for (const question of many(talo, only('gap', { sentences }))) assert.equal(question?.cue, `Uusi ${GAP} on järven rannalla.`);

  const withExample = word('talo', 'house', { example: 'Talo on iso, ja talo on vanha.' });
  assert.equal(buildQuestion(withExample, only('gap', { sentences }))?.cue, `${GAP} on iso, ja ${GAP} on vanha.`);
});

test('a missing-word question never offers another word from the same sentence', () => {
  for (const question of many(talo, only('gap', { sentences: ['Koira ja talo ja kissa.'] }))) {
    assert.deepEqual(question!.options.filter((option) => ['koira', 'kissa'].includes(option)), []);
  }
});

test('the better a word is known, the harder its question', () => {
  const sentences = ['Uusi talo on järven rannalla.'];
  const kindsAt = (item: KnowledgeItem) =>
    [...new Set(many(item, context({ sentences, pool: [...pool, item] })).map((question) => question!.kind))].sort();
  assert.deepEqual(kindsAt(word('talo', 'house')), ['gap', 'meaning', 'word']);
  assert.deepEqual(kindsAt(word('talo', 'house', known(3))), ['gap', 'type', 'word']);
  assert.deepEqual(kindsAt(word('talo', 'house', known(10))), ['gap', 'type']);
});

test('a tiny sheet still gets questions, and long phrases are never typed', () => {
  assert.equal(buildQuestion(talo, context({ pool: [talo] }))?.kind, 'type');
  const phrase = word('minulla ei ole aikaa siihen', "I don't have time for that");
  assert.equal(buildQuestion(phrase, only('type')), null);
  assert.ok(buildQuestion(phrase, context()));
});

test('questions: one per word, in order, passing over words that cannot be asked about', () => {
  const phrase = word('minulla ei ole aikaa siihen', "I don't have time for that");
  const questions = buildQuestions([phrase, talo, talo, pool[1], pool[2]], 2, only('type'));
  assert.deepEqual(questions.map(({ item }) => item.finnish), ['talo', 'koira']);
});

const typed = (answer: string, given: string) =>
  judgeAnswer({ kind: 'type', cue: '', options: [], answer, item: talo } satisfies WordQuestion, given);

test('typed answers: case and spaces are ignored, small slips are close, the rest is wrong', () => {
  assert.equal(typed('järvi', ' Järvi '), 'right');
  assert.equal(typed('järvi', 'ja\u0308rvi'), 'right', 'ä typed as two characters');
  assert.equal(typed('talo / koti', 'koti'), 'right');
  assert.equal(typed('järvi', 'jarvi'), 'close');
  assert.equal(typed('koira', 'koiraa'), 'close');
  assert.equal(typed('tuli', 'tuuli'), 'wrong', 'one letter makes another word');
  assert.equal(typed('koira', 'kissa'), 'wrong');
  assert.equal(typed('koira', ''), 'wrong');
  assert.equal(typed('koira', '!'), 'wrong');
});

test('comparing words', () => {
  assert.equal(overlap('to read', 'read; study'), true);
  assert.equal(overlap('light', 'lightning'), false);
  assert.deepEqual(
    [['kissa', 'kisa'], ['kissa', 'kizza'], ['kissa', 'kissa'], ['kissa', 'xkissa'], ['kissa', 'kissaxy']].map(([a, b]) => isOneLetterOff(a, b)),
    [true, false, false, true, false],
  );
});
