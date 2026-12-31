import type { SelectOptions, SessionSelector } from './ports/SessionSelector.ts';
import type { KnowledgeItem, NamedCard, QuizCard } from './types.ts';
import { isWordIn } from './questions/words.ts';

const DUE_NOW = () => new Date(0);

/** The words asked for by name, due or not, and `due` others that are due. */
export function pickCards(
  pool: KnowledgeItem[],
  names: string[],
  due: number,
  selector: SessionSelector,
  { now, dueAt }: Omit<SelectOptions, 'size'>,
): { named: NamedCard[]; due: QuizCard[] } {
  const named = names.map((word): NamedCard => {
    const item = pool.find(({ finnish }) => isWordIn(finnish, word));
    // The selector also decides which way a word is asked.
    const [card] = item ? selector.select([item], { size: 1, now, dueAt: DUE_NOW }) : [];
    return { word, card: card ?? null };
  });
  const taken = new Set(named.map(({ card }) => card?.item.rowNumber));
  const others = pool.filter(({ rowNumber }) => !taken.has(rowNumber));
  return { named, due: due > 0 ? selector.select(others, { size: due, now, dueAt }) : [] };
}
