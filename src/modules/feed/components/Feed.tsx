'use client';

import { useEffect } from 'react';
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

  // A new set starts with no word left open.
  useEffect(() => close(), [feed.setId, close]);

  if (feed.setId === null) {
    return (
      <p className="mx-auto max-w-xl animate-pulse py-24 text-center text-gray-600" role="status">
        Finding your place…
      </p>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        {feed.part ? (
          <h2 className="min-w-0 flex-1 text-lg font-semibold text-gray-900">{feed.part.title || 'My story'}</h2>
        ) : (
          <Choice label="Level" options={LEVELS} value={feed.level} onChange={(level) => feed.changeLevel(level)} />
        )}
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

      {feed.caughtUp && (
        <p className="mb-4 rounded-2xl bg-indigo-50 px-5 py-3 text-gray-800">
          You’ve read all of your story. New parts in your sheet show up here first.
        </p>
      )}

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
          key={feed.setId}
          cards={feed.cards}
          startAt={feed.startAt}
          onReach={feed.reach}
          renderCard={(card) => <FeedCardView card={card} feed={feed} lookup={lookup} onWordTap={toggle} />}
        />
      )}
    </div>
  );
}
