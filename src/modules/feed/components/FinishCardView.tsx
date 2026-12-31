'use client';

import { useMemo, useState } from 'react';
import { AddButton, useAddWords } from '@/modules/session-history';
import type { Finish } from '../hooks/useFeed';
import type { WordMeaning } from '../types';
import Card from './Card';

interface Props {
  finish: Finish;
  score: { right: number; total: number };
  /** The reader's own words answered wrong in this set. */
  missed: WordMeaning[];
  lookedUp: WordMeaning[];
}

const BUTTON = 'w-full rounded-xl px-4 py-3 font-semibold';

export default function FinishCardView({ finish, score, missed, lookedUp }: Props) {
  const [main, ...others] = finish.actions;
  return (
    <Card>
      <h2 className="text-xl font-semibold text-gray-900">{finish.title}</h2>
      {score.total > 0 && (
        <p className="mt-1 text-gray-700">
          {score.right} of {score.total} right.
        </p>
      )}
      {missed.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-gray-700">These need more practice. Tap to see the meaning.</p>
          <ul className="flex flex-wrap gap-2">
            {missed.map((entry) => (
              <li key={entry.word}><RecallChip {...entry} /></li>
            ))}
          </ul>
        </div>
      )}
      {lookedUp.length > 0 && <LookedUpWords words={lookedUp} />}
      {finish.notes.map((note) => <p key={note} className="mt-4 text-gray-700">{note}</p>)}
      <div className="mt-5 space-y-2">
        <button type="button" onClick={main.run} className={`${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`}>
          {main.label}
        </button>
        {others.map(({ label, run }) => (
          <button key={label} type="button" onClick={run} className={`${BUTTON} text-indigo-700 hover:bg-indigo-50`}>
            {label}
          </button>
        ))}
      </div>
    </Card>
  );
}

/** Few enough to see at a glance. */
const WORDS_SHOWN = 8;

/** Words looked up today, this set's first. Each can be added to the sheet, and then comes back in quizzes. */
function LookedUpWords({ words }: { words: WordMeaning[] }) {
  const [showAll, setShowAll] = useState(false);
  const met = useMemo(() => words.map(({ word }) => word), [words]);
  const { baseForms, statusOf, add, problem } = useAddWords(met, 'fi', 'en');
  return (
    <div className="mt-4">
      <p className="mb-2 text-gray-700">You looked these up today. Add the ones you want to learn to your sheet.</p>
      {problem && <p role="alert" className="mb-2 text-sm text-red-700">{problem}</p>}
      <ul className="divide-y divide-gray-100">
        {(showAll ? words : words.slice(0, WORDS_SHOWN)).map(({ word, meaning, sentence }) => {
          const baseForm = baseForms.map.get(word) ?? word;
          return (
            <li key={word} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span lang="fi" className="font-medium text-gray-900">{word}</span>
                <span className="text-gray-600">: {meaning}</span>
                {baseForm.toLowerCase() !== word.toLowerCase() && (
                  <span className="block text-sm text-gray-600">
                    Base form: <span lang="fi">{baseForm}</span>
                  </span>
                )}
              </span>
              <AddButton
                baseForm={baseForm}
                status={statusOf(baseForm)}
                ready={baseForms.status !== 'loading'}
                onAdd={() => void add(baseForm, sentence)}
              />
            </li>
          );
        })}
      </ul>
      {!showAll && words.length > WORDS_SHOWN && (
        <button type="button" onClick={() => setShowAll(true)} className="py-2 font-medium text-indigo-700 hover:underline">
          Show all {words.length}
        </button>
      )}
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
