'use client';

import { useEffect, useRef, useState } from 'react';
import type { Layout } from '../preferences';
import type { FeedCard } from '../types';

export interface LayoutProps {
  cards: FeedCard[];
  /** `next` moves on to the card after this one. */
  renderCard: (card: FeedCard, next: () => void) => React.ReactNode;
}

/** Social-media style: everything in one column. */
function ScrollLayout({ cards, renderCard }: LayoutProps) {
  const column = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // In braces: newer browsers return a promise here, which React would take for a cleanup function.
    window.scrollTo(0, 0);
  }, []);

  const scrollTo = (index: number) => {
    // After the next paint: a graded card shrinks first, which moves the ones below it.
    requestAnimationFrame(() => {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      column.current?.children[index]?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    });
  };

  return (
    <div ref={column} className="space-y-4">
      {cards.map((card, i) => (
        // The margin keeps the card clear of the top bar when it is scrolled to.
        <div key={card.id} className="scroll-mt-20">{renderCard(card, () => scrollTo(i + 1))}</div>
      ))}
    </div>
  );
}

/** One card on screen at a time, with a progress bar. */
function StepsLayout({ cards, renderCard }: LayoutProps) {
  // By id, so cards coming or going above don't swap the one being read. If that one itself goes (an
  // exercise that turned out to have no word), whatever took its place is shown.
  const [current, setCurrent] = useState({ id: cards[0].id, index: 0 });
  const found = cards.findIndex((card) => card.id === current.id);
  const index = found >= 0 ? found : Math.min(current.index, cards.length - 1);
  const go = (to: number) => {
    if (!cards[to]) return;
    setCurrent({ id: cards[to].id, index: to });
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
      <div key={cards[index].id}>{renderCard(cards[index], () => go(index + 1))}</div>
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
            className="ml-auto rounded-xl px-5 py-3 font-medium text-gray-700 hover:bg-gray-100"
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
