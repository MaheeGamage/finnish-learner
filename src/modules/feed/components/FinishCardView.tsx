'use client';

import { useState } from 'react';
import type { Level } from '@/modules/content';
import type { WordMeaning } from '../types';
import Card from './Card';

interface Props {
  score: { right: number; total: number };
  /** The reader's own words answered wrong in this set. */
  missed: WordMeaning[];
  lookedUp: WordMeaning[];
  level: Level;
  nextLevel: Level;
  onMore: () => void;
}

export default function FinishCardView({ score, missed, lookedUp, level, nextLevel, onMore }: Props) {
  return (
    <Card>
      <h2 className="text-xl font-semibold text-gray-900">Hyvä! That’s a full set.</h2>
      {score.total > 0 && (
        <p className="mt-1 text-gray-700">
          {score.right} of {score.total} right.
        </p>
      )}
      <Recall title="These need more practice. Tap to see the meaning." words={missed} />
      <Recall title="You looked these up. Remember them?" words={lookedUp} />
      {nextLevel !== level && (
        <p className="mt-4 text-gray-700">
          {nextLevel > level ? 'That looked easy' : 'That looked hard'}, so the next set is {nextLevel}.
        </p>
      )}
      <button
        type="button"
        onClick={onMore}
        className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700"
      >
        More posts
      </button>
    </Card>
  );
}

function Recall({ title, words }: { title: string; words: WordMeaning[] }) {
  if (words.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="mb-2 text-gray-700">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {words.map((entry) => (
          <li key={entry.word}><RecallChip {...entry} /></li>
        ))}
      </ul>
    </div>
  );
}

function RecallChip({ word, meaning }: WordMeaning) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-expanded={open}
      className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-left text-gray-800"
    >
      <span lang="fi" className="font-medium">{word}</span>
      {open && <span className="text-gray-600">: {meaning}</span>}
    </button>
  );
}
