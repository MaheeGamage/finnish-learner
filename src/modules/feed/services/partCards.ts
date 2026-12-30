import { splitText } from '../../content/posts/splitText.ts';
import { parsePart } from '../../story/parsePart.ts';
import type { StoryPart } from '../../story/types';
import type { FeedCard, WordQuiz } from '../types.ts';
import { questionCards } from './batch.ts';
import { checkFrom } from './checks.ts';

const pieceId = (part: StoryPart, number: number): string => `part:${part.rowNumber}:${number}`;

/**
 * Lays out one part of a story: its text in short pieces, each question right after what it is
 * about, then a few questions on the reader's own words, and a finish line.
 */
export function buildPartCards(part: StoryPart, quiz: WordQuiz, wordCount: number): FeedCard[] {
  const author = part.story || part.title || 'My story';
  const sections = parsePart(part.text).map((section) => ({ ...section, pieces: splitText(section.text) }));
  const total = sections.reduce((sum, { pieces }) => sum + pieces.length, 0);

  let number = 0;
  let asked = 0;
  const cards = sections.flatMap(({ pieces, meanings, questions }): FeedCard[] => [
    ...pieces.map((text): FeedCard => {
      const id = pieceId(part, ++number);
      return { kind: 'story', id, piece: { id, author, badge: `${number} of ${total}`, text, meanings } };
    }),
    ...questions.map((question): FeedCard => {
      const id = `check:${part.rowNumber}:${++asked}`;
      return { kind: 'check', id, about: author, check: checkFrom(question, id) };
    }),
  ]);
  return [...cards, ...questionCards(quiz, undefined, 0, wordCount), { kind: 'finish', id: 'finish' }];
}

/** The card to open a part at: the one reached last time. Undefined to start at the top. */
export const resumeAt = (part: StoryPart, cards: FeedCard[]): string | undefined => {
  if (part.place <= 1) return undefined;
  // The text may have become shorter since: then the last piece there is.
  return cards.filter((card) => card.kind === 'story').slice(0, part.place).at(-1)?.id;
};
