'use client';

import { useMemo } from 'react';
import { useAddWords } from '../hooks/useAddWords';
import AddButton from './AddButton';
import type { AggregatedTranslation } from '../types';

interface WordTableProps {
  words: AggregatedTranslation[];
  sourceLang: 'en' | 'fi';
  targetLang: 'en' | 'fi';
}

/** Every word looked up in this session. Nothing is saved until the user adds it. */
export default function WordTable({ words, sourceLang, targetLang }: WordTableProps) {
  const met = useMemo(() => words.map(({ word }) => word), [words]);
  const { baseForms, statusOf, add, problem } = useAddWords(met, sourceLang, targetLang);

  // The sheet's words are Finnish, so only those can be added.
  const canAdd = sourceLang === 'fi';

  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-600 mb-2">Most Translated Words</h3>
      {canAdd && (
        <p className="mb-2 text-xs text-gray-500">
          {baseForms.status === 'unavailable'
            ? 'Base forms couldn’t be loaded, so Add saves the word as it appears in the text.'
            : 'Add saves the base form to your sheet.'}
        </p>
      )}
      {problem && (
        <p role="alert" className="mb-2 text-sm text-red-600">
          {problem}
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <th className="px-3 py-2 text-left font-medium">Word</th>
              <th className="px-3 py-2 text-left font-medium">Translation</th>
              {canAdd && <th className="px-3 py-2 text-left font-medium">Base form</th>}
              <th className="px-3 py-2 text-center font-medium">Times</th>
              <th className="px-3 py-2 text-center font-medium">Type</th>
              {canAdd && (
                <th aria-label="Add to sheet" className="sticky right-0 bg-gray-50 px-3 py-2" />
              )}
            </tr>
          </thead>
          <tbody>
            {words.map((item, idx) => {
              const baseForm = baseForms.map.get(item.word) ?? item.word;
              const background = idx % 2 === 0 ? 'bg-white' : 'bg-gray-50';
              return (
                <tr key={item.word} className={background}>
                  <td className="px-3 py-2 font-medium text-gray-800">{item.word}</td>
                  <td className="px-3 py-2 text-indigo-600">
                    {typeof item.translation === 'string'
                      ? item.translation
                      : (item.translation as { fallbackTranslation?: string | null })?.fallbackTranslation || 'Translation error'}
                  </td>
                  {canAdd && (
                    <td className="px-3 py-2 text-gray-800">{baseForms.status === 'loading' ? '…' : baseForm}</td>
                  )}
                  <td className="px-3 py-2 text-center">
                    <span className={`inline-block min-w-[1.5rem] text-center px-1.5 py-0.5 rounded-full text-xs font-semibold
                      ${item.count > 2 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                      {item.count}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full
                      ${item.type === 'hover' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                      {item.type}
                    </span>
                  </td>
                  {canAdd && (
                    // Stays in view when the table is wider than a phone's screen.
                    <td className={`sticky right-0 px-3 py-2 text-right ${background}`}>
                      <AddButton
                        baseForm={baseForm}
                        status={statusOf(baseForm)}
                        ready={baseForms.status !== 'loading'}
                        onAdd={() => void add(baseForm, item.sentence)}
                      />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
