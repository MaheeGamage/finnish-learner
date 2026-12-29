import type { KnowledgeItem } from '../types';
import { GAP, QUESTION_KINDS, type QuestionKind, type WordQuestion } from './types.ts';
import { alternatives, overlap, wholeWord } from './words.ts';

export interface QuestionContext {
  /** Every word in the sheet: wrong options come from here. */
  pool: KnowledgeItem[];
  /** Real Finnish sentences to cut gaps in, besides the sheet's own examples. */
  sentences: string[];
  /** The kinds the learner wants. */
  kinds: readonly QuestionKind[];
  /** Interval (s) from which a word counts as Known. The learner's own pace setting. */
  knownThresholdSeconds: number;
  /** 0 to 1, like Math.random. Tests pass their own. */
  random?: () => number;
}

const WRONG_OPTIONS = 3;
/** With fewer than this many wrong options, guessing is too easy to count as knowing. */
const MIN_WRONG_OPTIONS = 2;

const SENTENCE_WORDS = { min: 3, max: 25 };
/** Longer entries are phrases, and typing them out letter by letter is no fun. */
const TYPABLE = { words: 2, letters: 20 };

/**
 * The better a word is known, the more its question asks for. `upTo` is the word's interval as a
 * share of the Known threshold, so this follows whatever pace the learner has set. New words are at 0.
 */
const STEPS: { upTo: number; kinds: QuestionKind[] }[] = [
  { upTo: 0.04, kinds: ['meaning', 'word', 'gap'] }, // new, or just got wrong
  { upTo: 0.25, kinds: ['word', 'gap', 'type'] },
  { upTo: Infinity, kinds: ['gap', 'type'] },
];

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  return items
    .map((item) => ({ item, at: random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
}

/** Kinds to try, best first: those that suit how well the word is known, then the other chosen ones. */
function kindsFor(item: KnowledgeItem, { kinds, knownThresholdSeconds }: QuestionContext, random: () => number) {
  const share = item.lastTested ? (item.intervalSeconds ?? 0) / knownThresholdSeconds : 0;
  const step = STEPS.find(({ upTo }) => share < upTo) ?? STEPS[STEPS.length - 1];
  const suited = shuffled(step.kinds, random).filter((kind) => kinds.includes(kind));
  return [...suited, ...QUESTION_KINDS.filter((kind) => kinds.includes(kind) && !suited.includes(kind))];
}

const isPhrase = (text: string): boolean => text.split(' ').length > 3;

/**
 * How much an option stands out next to the answer. One that looks different gives itself away: the
 * only phrase among words, the only "to ..." among nouns, or the only word with that case ending.
 */
function standsOut(option: string, answer: string, side: 'finnish' | 'translation'): number {
  const alike =
    side === 'finnish' ? option.slice(-2) === answer.slice(-2) : option.startsWith('to ') === answer.startsWith('to ');
  return (isPhrase(option) === isPhrase(answer) ? 0 : 2) + (alike ? 0 : 1);
}

/** The answer among wrong options from the sheet, or null if there are too few. */
function optionsFor(
  item: KnowledgeItem,
  side: 'finnish' | 'translation',
  { pool }: QuestionContext,
  random: () => number,
  allowed: (option: string) => boolean = () => true,
): string[] | null {
  const answer = item[side];
  const others = pool
    // Words that mean the same would make a second right answer.
    .filter((other) => !overlap(other.finnish, item.finnish) && !overlap(other.translation, item.translation))
    .map((other) => other[side])
    .filter(allowed);
  const wrong = shuffled([...new Set(others)], random)
    .sort((a, b) => standsOut(a, answer, side) - standsOut(b, answer, side))
    .slice(0, WRONG_OPTIONS);
  return wrong.length < MIN_WRONG_OPTIONS ? null : shuffled([answer, ...wrong], random);
}

/** A sentence with the word in it: the sheet's own example if it fits, else one of the shortest. */
function sentenceWith({ finnish, example }: KnowledgeItem, sentences: string[], random: () => number): string | null {
  const fits = (sentence: string) => {
    const words = sentence.trim().split(/\s+/).length;
    return words >= SENTENCE_WORDS.min && words <= SENTENCE_WORDS.max && wholeWord(finnish).test(sentence);
  };
  if (example && fits(example)) return example;
  const [found] = shuffled(sentences.filter(fits).sort((a, b) => a.length - b.length).slice(0, 3), random);
  return found ?? null;
}

const isTypable = (finnish: string): boolean =>
  alternatives(finnish).some((word) => word.length <= TYPABLE.letters && word.split(' ').length <= TYPABLE.words);

type Builder = (item: KnowledgeItem, context: QuestionContext, random: () => number) => Omit<WordQuestion, 'item'> | null;

/** One builder per kind. Each returns null when this word can't be asked that way. */
const BUILDERS: Record<QuestionKind, Builder> = {
  meaning: (item, context, random) => {
    const options = optionsFor(item, 'translation', context, random);
    return options && { kind: 'meaning', cue: item.finnish, options, answer: item.translation };
  },
  word: (item, context, random) => {
    const options = optionsFor(item, 'finnish', context, random);
    return options && { kind: 'word', cue: item.translation, options, answer: item.finnish };
  },
  gap: (item, context, random) => {
    const sentence = sentenceWith(item, context.sentences, random);
    if (!sentence) return null;
    const options = optionsFor(item, 'finnish', context, random, (option) => !wholeWord(option).test(sentence));
    return options && { kind: 'gap', cue: sentence.replace(wholeWord(item.finnish), GAP), options, answer: item.finnish };
  },
  type: (item) =>
    isTypable(item.finnish) ? { kind: 'type', cue: item.translation, options: [], answer: item.finnish } : null,
};

/** A question about one word, or null when none of the chosen kinds can ask about it. */
export function buildQuestion(item: KnowledgeItem, context: QuestionContext): WordQuestion | null {
  const random = context.random ?? Math.random;
  for (const kind of kindsFor(item, context, random)) {
    const question = BUILDERS[kind](item, context, random);
    if (question) return { ...question, item };
  }
  return null;
}

/** Up to `count` questions, one per word, taking `items` in order and passing over words that can't be asked about. */
export function buildQuestions(items: KnowledgeItem[], count: number, context: QuestionContext): WordQuestion[] {
  const questions: WordQuestion[] = [];
  const asked = new Set<number>();
  for (const item of items) {
    if (questions.length >= count) break;
    if (asked.has(item.rowNumber)) continue;
    asked.add(item.rowNumber);
    const question = buildQuestion(item, context);
    if (question) questions.push(question);
  }
  return questions;
}
