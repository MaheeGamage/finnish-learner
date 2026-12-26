'use client';

import { useState } from 'react';
import type { Post } from '@/modules/content';
import { TappableText, type WordLookup } from '@/modules/reader';
import { translateText } from '@/modules/translation';
import { shiftLevel } from '../services/batch';
import Card from './Card';

interface Props {
  post: Post;
  /** The feed's current level, to confirm a change made from this post. */
  level: string;
  lookup: WordLookup | null;
  onWordTap: (textId: string, tokenIndex: number, word: string) => void;
  onRate: (by: -1 | 1) => void;
}

type Translation = { status: 'hidden' | 'loading' | 'error' } | { status: 'shown'; text: string };

export default function PostCardView({ post, level, lookup, onWordTap, onRate }: Props) {
  const [translation, setTranslation] = useState<Translation>({ status: 'hidden' });
  const [rated, setRated] = useState(false);

  const toggleTranslation = async () => {
    if (translation.status === 'shown') return setTranslation({ status: 'hidden' });
    setTranslation({ status: 'loading' });
    try {
      setTranslation({ status: 'shown', text: await translateText(post.text, 'fi', 'en') });
    } catch {
      setTranslation({ status: 'error' });
    }
  };

  const rate = (by: -1 | 1) => {
    setRated(true);
    onRate(by);
  };

  return (
    <Card>
      <header className="mb-3 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xl" aria-hidden>
          {post.emoji}
        </span>
        <span className="min-w-0 flex-1 font-semibold text-gray-900">{post.author}</span>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">{post.level}</span>
      </header>

      <TappableText
        id={post.id}
        text={post.text}
        lookup={lookup}
        onWordTap={onWordTap}
        className="text-lg leading-relaxed text-gray-800"
      />

      {translation.status === 'shown' && (
        <p className="mt-3 whitespace-pre-wrap border-l-2 border-indigo-200 pl-3 text-gray-600">{translation.text}</p>
      )}
      {translation.status === 'error' && (
        <p className="mt-3 text-sm text-red-700" role="alert">Couldn’t translate this. Try again.</p>
      )}

      <footer className="mt-4 flex flex-wrap items-center gap-x-4 border-t border-gray-100 pt-2 text-sm">
        <button
          type="button"
          onClick={toggleTranslation}
          disabled={translation.status === 'loading'}
          className="py-2 font-medium text-indigo-700 hover:underline disabled:opacity-60"
        >
          {translation.status === 'loading' ? 'Translating…' : translation.status === 'shown' ? 'Hide translation' : 'Translate'}
        </button>
        <span className="flex-1" />
        {rated ? (
          <span className="py-2 text-gray-600" role="status">Next posts: {level}</span>
        ) : (
          <>
            {shiftLevel(post.level, 1) && (
              <button type="button" onClick={() => rate(1)} className="py-2 text-gray-600 hover:text-gray-900">
                Too easy
              </button>
            )}
            {shiftLevel(post.level, -1) && (
              <button type="button" onClick={() => rate(-1)} className="py-2 text-gray-600 hover:text-gray-900">
                Too hard
              </button>
            )}
          </>
        )}
      </footer>
    </Card>
  );
}
