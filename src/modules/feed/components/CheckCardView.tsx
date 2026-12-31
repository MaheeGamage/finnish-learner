'use client';

import { TappableText, type WordLookup, type WordTap } from '@/modules/reader';
import { AnswerOptions } from '@/modules/vocab-test';
import type { Check } from '../types';
import Card from './Card';

interface Props {
  id: string;
  /** Who wrote the text it is about. */
  about?: string;
  check: Check;
  /** The chosen option, once answered. */
  chosen?: string;
  onAnswer: (option: string) => void;
  lookup: WordLookup | null;
  onWordTap: (tap: WordTap) => void;
}

export default function CheckCardView({ id, about, check, chosen, onAnswer, lookup, onWordTap }: Props) {
  const promptClass = 'text-lg font-semibold text-gray-900';
  return (
    <Card>
      <p className="mb-2 text-sm text-gray-600">{about ? `About the text · ${about}` : 'Question'}</p>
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
      <div className="mt-4">
        <AnswerOptions options={check.options} answer={check.answer} chosen={chosen} onChoose={onAnswer} />
      </div>
      <p className="mt-3 min-h-6 text-gray-700" role="status">
        {chosen !== undefined && (chosen === check.answer ? '✅ Oikein! That’s right.' : `The answer is “${check.answer}”.`)}
      </p>
    </Card>
  );
}
