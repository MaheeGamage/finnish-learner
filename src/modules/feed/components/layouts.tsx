'use client';

import { useState } from 'react';
import type { Layout } from '../preferences';
import type { FeedCard } from '../types';

export interface LayoutProps {
  cards: FeedCard[];
  renderCard: (card: FeedCard) => React.ReactNode;
}

/** Social-media style: everything in one column. */
function ScrollLayout({ cards, renderCard }: LayoutProps) {
  return (
    <div className="space-y-4">
      {cards.map((card) => (
        <div key={card.id}>{renderCard(card)}</div>
      ))}
    </div>
  );
}

/** One card on screen at a time, with a progress bar. */
function StepsLayout({ cards, renderCard }: LayoutProps) {
  // By id, not index: a review card arriving late must not swap the card being read.
  const [currentId, setCurrentId] = useState(cards[0].id);
  const index = Math.max(0, cards.findIndex((card) => card.id === currentId));
  const go = (to: number) => {
    setCurrentId(cards[to].id);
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
