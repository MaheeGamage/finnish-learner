'use client';

import { TappableText, type WordLookup } from '@/modules/reader';
import type { Check } from '../types';
import Card from './Card';

interface Props {
  id: string;
  /** Whose post the question is about. */
  about: string;
  check: Check;
  /** The chosen option, once answered. */
  chosen?: string;
  onAnswer: (option: string) => void;
  lookup: WordLookup | null;
  onWordTap: (textId: string, tokenIndex: number, word: string) => void;
}

function optionStyle(option: string, answer: string, chosen?: string): string {
  if (chosen === undefined) return 'border-gray-200 text-gray-800 hover:border-indigo-400 hover:bg-indigo-50';
  if (option === answer) return 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-800';
  if (option === chosen) return 'border-red-400 bg-red-50 text-red-800';
  return 'border-gray-200 text-gray-500';
}

export default function CheckCardView({ id, about, check, chosen, onAnswer, lookup, onWordTap }: Props) {
  const promptClass = 'text-lg font-semibold text-gray-900';
  return (
    <Card>
      <p className="mb-2 text-sm text-gray-600">Quick check · {about}</p>
      {check.promptLang === 'fi' ? (
        <TappableText id={`${id}:prompt`} text={check.prompt} lookup={lookup} onWordTap={onWordTap} className={promptClass} />
      ) : (
        <p className={promptClass}>{check.prompt}</p>
      )}
      {check.sentence && (
        <div className="mt-2">
          <TappableText
            id={`${id}:sentence`}
            text={check.sentence}
            lookup={lookup}
            onWordTap={onWordTap}
            className="text-lg leading-relaxed text-gray-800"
          />
        </div>
      )}
      <div className="mt-4 grid gap-2">
        {check.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={chosen !== undefined}
            onClick={() => onAnswer(option)}
            className={`rounded-xl border px-4 py-3 text-left transition-colors ${optionStyle(option, check.answer, chosen)}`}
          >
            {option}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-6 text-gray-700" role="status">
        {chosen !== undefined && (chosen === check.answer ? '✅ Oikein! That’s right.' : `The answer is “${check.answer}”.`)}
      </p>
    </Card>
  );
}
