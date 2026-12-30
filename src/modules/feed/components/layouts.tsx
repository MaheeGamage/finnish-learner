'use client';

import { useEffect, useRef, useState } from 'react';
import type { Layout } from '../preferences';
import type { FeedCard } from '../types';

export interface LayoutProps {
  cards: FeedCard[];
  renderCard: (card: FeedCard) => React.ReactNode;
  /** Id of the card to open at. The first one by default. */
  startAt?: string;
  /** Called with the id of the card the reader has got to. */
  onReach: (cardId: string) => void;
}

/** How long scrolling must have stopped. Shorter would count cards that only flew past. */
const SETTLED_MS = 700;
/** A card counts as reached once its top is this far up the screen (0 = top, 1 = bottom). */
const REACHED_AT = 0.6;

/** Social-media style: everything in one column. */
function ScrollLayout({ cards, renderCard, startAt, onReach }: LayoutProps) {
  const column = useRef<HTMLDivElement>(null);
  const elementOf = (id?: string) =>
    [...(column.current?.children ?? [])].find((child) => (child as HTMLElement).dataset.card === id);

  // Only on opening: afterwards the reader decides where to be.
  const openAt = useRef(startAt);
  useEffect(() => {
    const start = elementOf(openAt.current);
    if (start) start.scrollIntoView();
    else window.scrollTo(0, 0);
  }, []);

  const reach = useRef(onReach);
  useEffect(() => {
    reach.current = onReach;
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const report = () => {
      const children = [...(column.current?.children ?? [])] as HTMLElement[];
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
      const line = window.innerHeight * REACHED_AT;
      const last = children.filter((child) => atBottom || child.getBoundingClientRect().top <= line).at(-1);
      if (last?.dataset.card) reach.current(last.dataset.card);
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(report, SETTLED_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div ref={column} className="space-y-4">
      {cards.map((card) => (
        // The margin keeps the card clear of the top bar when it is scrolled to.
        <div key={card.id} data-card={card.id} className="scroll-mt-20">{renderCard(card)}</div>
      ))}
    </div>
  );
}

/** One card on screen at a time, with a progress bar. */
function StepsLayout({ cards, renderCard, startAt, onReach }: LayoutProps) {
  // By id, so cards coming or going above don't swap the one being read. If that one itself goes (a
  // question that turned out to have no word), whatever took its place is shown.
  const [current, setCurrent] = useState({ id: startAt ?? cards[0].id, index: 0 });
  const found = cards.findIndex((card) => card.id === current.id);
  const index = found >= 0 ? found : Math.min(current.index, cards.length - 1);
  const go = (to: number) => {
    setCurrent({ id: cards[to].id, index: to });
    onReach(cards[to].id);
    window.scrollTo(0, 0);
  };
  return (
    <div>
      <div
        className="mb-4 h-2 overflow-hidden rounded-full bg-gray-200"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={cards.length}
        aria-valuenow={index + 1}
      >
        <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${((index + 1) / cards.length) * 100}%` }} />
      </div>
      <div key={cards[index].id}>{renderCard(cards[index])}</div>
      <div className="mt-4 flex justify-between gap-3">
        {index > 0 && (
          <button type="button" onClick={() => go(index - 1)} className="rounded-xl px-5 py-3 font-medium text-gray-700 hover:bg-gray-100">
            Back
          </button>
        )}
        {index < cards.length - 1 && (
          <button
            type="button"
            onClick={() => go(index + 1)}
            className="ml-auto rounded-xl bg-indigo-600 px-8 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
}

// To try another design: add its name to LAYOUTS in preferences.ts and its component here.
export const LAYOUT_VIEWS: Record<Layout, { label: string; View: React.ComponentType<LayoutProps> }> = {
  scroll: { label: 'Scroll', View: ScrollLayout },
  steps: { label: 'One at a time', View: StepsLayout },
};
