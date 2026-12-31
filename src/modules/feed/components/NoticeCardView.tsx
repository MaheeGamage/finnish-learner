'use client';

import type { NoWords } from '../types';
import Card from './Card';

const NOTICE: Record<NoWords, { title: string; hint: string; retry?: string }> = {
  unauthenticated: {
    title: 'Sign in to practise your own words',
    hint: 'Use “Sign in” in the top bar. You can keep reading without it.',
  },
  'no-sheet': {
    title: 'Connect your sheet to practise your own words',
    hint: 'Use “No sheet” in the top bar (in the menu on a phone), then come back here.',
    retry: 'I’ve connected it',
  },
  error: { title: 'Couldn’t get the words from your sheet', hint: 'You can keep reading.', retry: 'Try again' },
  empty: {
    title: 'No words to practise right now',
    hint: 'Your words come back when they are due. To learn new ones, look them up and add them at the end.',
  },
};

/** Stands where the first question would be, when there are none to ask. */
export default function NoticeCardView({ reason, onRetry }: { reason: NoWords; onRetry: () => void }) {
  const { title, hint, retry } = NOTICE[reason];
  return (
    <Card>
      <p className="font-semibold text-gray-900">{title}</p>
      <p className="mt-1 text-gray-600">{hint}</p>
      {retry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
        >
          {retry}
        </button>
      )}
    </Card>
  );
}
