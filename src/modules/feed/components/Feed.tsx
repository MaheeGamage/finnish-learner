'use client';

import { useEffect, useRef } from 'react';
import type { Post } from '@/modules/content';
import { useWordLookup } from '@/modules/reader';
// Not the content barrel: it also exports file readers, which can't be bundled for the browser.
import { LEVELS } from '../../content/posts/types';
import { useFeed } from '../hooks/useFeed';
import { LAYOUTS } from '../types';
import FeedCardView from './FeedCardView';
import { LAYOUT_VIEWS } from './layouts';

export default function Feed({ posts }: { posts: Post[] }) {
  const feed = useFeed(posts);
  const { lookup, toggle, close } = useWordLookup('fi', 'en', feed.addLookedUp);
  const { View } = LAYOUT_VIEWS[feed.layout];

  // A new batch starts at the top, with no word left open.
  const shownBatch = useRef(feed.batchNumber);
  useEffect(() => {
    if (shownBatch.current === feed.batchNumber) return;
    shownBatch.current = feed.batchNumber;
    close();
    window.scrollTo(0, 0);
  }, [feed.batchNumber, close]);

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Choice label="Level" options={LEVELS} value={feed.level} onChange={(level) => feed.changeLevel(level)} />
        <Choice
          label="Layout"
          options={LAYOUTS}
          value={feed.layout}
          onChange={feed.setLayout}
          labelOf={(layout) => LAYOUT_VIEWS[layout].label}
        />
      </div>

      {feed.isEmpty ? (
        <div className="py-16 text-center">
          <p className="text-lg text-gray-800">You’ve read every post.</p>
          <button
            type="button"
            onClick={feed.startOver}
            className="mt-4 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Read them again
          </button>
        </div>
      ) : (
        <View
          key={feed.batchNumber}
          cards={feed.cards}
          renderCard={(card) => <FeedCardView card={card} feed={feed} lookup={lookup} onWordTap={toggle} />}
        />
      )}
    </div>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labelOf?: (value: T) => string;
}

function Choice<T extends string>({ label, options, value, onChange, labelOf = (v) => v }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-gray-100 p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            option === value ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {labelOf(option)}
        </button>
      ))}
    </div>
  );
}
