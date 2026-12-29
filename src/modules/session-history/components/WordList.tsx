'use client';

import { useEffect, useMemo, useState } from 'react';
import { meaningOf, lookupWord } from '@/modules/reader';
import { fetchSavedWords, saveVocab, type SaveStatus } from '@/modules/vocab-store';
import { groupByBaseForm, type LookedUpWord } from '../groupByBaseForm';
import { useBaseForms } from '../hooks/useBaseForms';
import type { TranslationEvent } from '../types';

interface WordListProps {
  events: TranslationEvent[];
  sourceLang: 'en' | 'fi';
  targetLang: 'en' | 'fi';
}

/** Result of pressing Add on one word. */
interface AddState {
  status: SaveStatus | 'adding';
  /** The meaning that went into the sheet. */
  meaning?: string;
}

const PROBLEM: Partial<Record<AddState['status'], string>> = {
  disabled: 'Saving is switched off.',
  'no-sheet': 'Connect a sheet in the top bar first.',
  'signed-out': 'Sign in again, then retry.',
  failed: 'Couldn’t add it. Try again.',
};

/** Every word looked up in this session, by base form. Nothing is saved until the user adds it. */
export default function WordList({ events, sourceLang, targetLang }: WordListProps) {
  const seenWords = useMemo(() => [...new Set(events.map((event) => event.word))], [events]);
  const baseForms = useBaseForms(seenWords, sourceLang);
  const words = useMemo(() => groupByBaseForm(events, baseForms.map), [events, baseForms.map]);
  const [added, setAdded] = useState<Record<string, AddState>>({});
  const [inSheet, setInSheet] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let current = true;
    void fetchSavedWords().then((saved) => {
      if (current) setInSheet(saved);
    });
    return () => {
      current = false;
    };
  }, []);

  const add = async ({ word, sentence }: LookedUpWord) => {
    const update = (state: AddState) => setAdded((prev) => ({ ...prev, [word]: state }));
    update({ status: 'adding' });
    try {
      // Looked up afresh: "menimme" is "we went", which would be wrong next to "mennä".
      const meaning = meaningOf(await lookupWord(word, sourceLang, targetLang));
      if (!meaning) return update({ status: 'failed' });
      const example = sentence === word ? undefined : sentence;
      update({ status: await saveVocab(word, meaning, sourceLang, targetLang, example), meaning });
    } catch {
      update({ status: 'failed' });
    }
  };

  if (baseForms.status === 'loading') return <p className="text-sm text-gray-500">Finding base forms…</p>;

  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-600">Words you looked up</h3>
      <p className="mb-2 text-xs text-gray-500">
        {baseForms.status === 'unavailable'
          ? 'Base forms couldn’t be loaded, so words are shown as they appear in the text.'
          : 'Add the ones you want to learn to your sheet. They are saved in their base form.'}
      </p>
      <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
        {words.map((entry) => (
          <WordRow
            key={entry.word}
            entry={entry}
            state={added[entry.word]}
            inSheet={inSheet.has(entry.word.toLowerCase())}
            // The sheet's words are Finnish, so only those can be added.
            onAdd={sourceLang === 'fi' ? () => void add(entry) : undefined}
          />
        ))}
      </ul>
    </div>
  );
}

interface WordRowProps {
  entry: LookedUpWord;
  state?: AddState;
  inSheet: boolean;
  onAdd?: () => void;
}

function WordRow({ entry, state, inSheet, onAdd }: WordRowProps) {
  const { word, seenAs, translation, sentence, count } = entry;
  const isAdded = state?.status === 'saved';
  const isInSheet = inSheet || state?.status === 'exists';
  const problem = state && PROBLEM[state.status];

  return (
    <li className="flex items-start gap-3 px-3 py-2.5 text-sm">
      <div className="min-w-0 flex-1">
        <p>
          <span className="font-medium text-gray-800">{word}</span>
          {isAdded && <span className="ml-2 text-indigo-600">{state.meaning}</span>}
          {!isAdded && seenAs.length === 0 && <span className="ml-2 text-indigo-600">{translation}</span>}
          {count > 1 && <span className="ml-2 text-xs text-gray-500">×{count}</span>}
        </p>
        {seenAs.length > 0 && (
          <p className="text-xs text-gray-500">
            seen as {seenAs.join(', ')}
            {!isAdded && ` (${translation})`}
          </p>
        )}
        {sentence && sentence !== word && <p className="mt-0.5 text-xs italic text-gray-500">{sentence}</p>}
        {problem && (
          <p role="alert" className="mt-0.5 text-xs text-red-600">
            {problem}
          </p>
        )}
      </div>
      {isAdded || isInSheet ? (
        <span role="status" className="shrink-0 py-1.5 text-xs font-medium text-emerald-700">
          {isAdded ? '✓ Added' : '✓ In your sheet'}
        </span>
      ) : (
        onAdd && (
          <button
            type="button"
            onClick={onAdd}
            disabled={state?.status === 'adding'}
            aria-label={`Add ${word} to your sheet`}
            className="shrink-0 rounded-lg border border-indigo-300 px-3 py-1.5 text-xs font-medium text-indigo-600
              transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {state?.status === 'adding' ? 'Adding…' : 'Add'}
          </button>
        )
      )}
    </li>
  );
}
