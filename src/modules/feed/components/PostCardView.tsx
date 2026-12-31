'use client';

import { useState } from 'react';
import type { Post } from '@/modules/content';
import { TappableText, type WordLookup, type WordTap } from '@/modules/reader';
import { shiftLevel } from '../services/batch';
import Card, { CardHeader } from './Card';
import DoneButton from './DoneButton';
import TranslateFooter from './TranslateFooter';

interface Props {
  post: Post;
  /** The feed's current level, to confirm a change made from this post. */
  level: string;
  lookup: WordLookup | null;
  onWordTap: (tap: WordTap) => void;
  onRate: (by: -1 | 1) => void;
  done: boolean;
  onDone: () => void;
  onTranslate: () => void;
}

export default function PostCardView({ post, level, lookup, onWordTap, onRate, done, onDone, onTranslate }: Props) {
  const [rated, setRated] = useState(false);

  const rate = (by: -1 | 1) => {
    setRated(true);
    onRate(by);
  };

  return (
    <Card>
      <CardHeader emoji={post.emoji} title={post.author} badge={post.level} />
      <TappableText
        id={post.id}
        text={post.text}
        lookup={lookup}
        onWordTap={onWordTap}
        className="text-lg leading-relaxed text-gray-800"
      />

      <TranslateFooter text={post.text} onTranslate={onTranslate}>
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
        <DoneButton done={done} onDone={onDone} />
      </TranslateFooter>
    </Card>
  );
}
