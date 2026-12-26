'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import type { Post } from '@/modules/content';
import { useWordLookup } from '@/modules/reader';
// Not the content barrel: it also exports file readers, which can't be bundled for the browser.
import { LEVELS } from '../../content/posts/types';
import { useFeed } from '../hooks/useFeed';
import { LAYOUTS } from '../preferences';
import Choice from './Choice';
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
        <div className="flex items-center gap-1">
          <Choice
            label="Layout"
            options={LAYOUTS}
            value={feed.layout}
            onChange={feed.setLayout}
            labelOf={(layout) => LAYOUT_VIEWS[layout].label}
          />
          <Link href="/settings#feed" aria-label="Feed settings" className="rounded-full p-2 text-gray-600 hover:bg-gray-100">
            <AdjustmentsHorizontalIcon className="h-5 w-5" aria-hidden />
          </Link>
        </div>
      </div>

      {feed.isEmpty ? (
        <div className="py-16 text-center">
          <p className="text-lg text-gray-800">You’ve read every post in your feed.</p>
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
