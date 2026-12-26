'use client';

import { TranslatableText, TRANSLATION_MODES } from '@/modules/reader';
import type { Grade, QuizCard } from '../types';

export const GRADES: { grade: Grade; label: string; className: string; key: string }[] = [
  { grade: 'again', label: 'Again', className: 'bg-red-100 text-red-700 hover:bg-red-200', key: '1' },
  { grade: 'hard', label: 'Hard', className: 'bg-amber-100 text-amber-700 hover:bg-amber-200', key: '2' },
  { grade: 'good', label: 'Good', className: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200', key: '3' },
  { grade: 'easy', label: 'Easy', className: 'bg-sky-100 text-sky-700 hover:bg-sky-200', key: '4' },
];

// Front/back of a card depend on its direction.
function faces(card: QuizCard): { tag: string; prompt: string; answer: string } {
  const { item, direction } = card;
  return direction === 'fi-en'
    ? { tag: 'FI → EN', prompt: item.finnish, answer: item.translation }
    : { tag: 'EN → FI', prompt: item.translation, answer: item.finnish };
}

interface QuizCardViewProps {
  card: QuizCard;
  revealed: boolean;
  onReveal: () => void;
  onGrade: (grade: Grade) => void;
  /** Show the key hints. Only for a host that handles those keys. */
  showShortcuts?: boolean;
}

// One flashcard with its grade buttons. Holds no state, so any screen can host it: the quiz page
// runs a queue of them, the feed drops single ones between posts.
export default function QuizCardView({ card, revealed, onReveal, onGrade, showShortcuts = false }: QuizCardViewProps) {
  const { tag, prompt, answer } = faces(card);
  return (
    <>
      {/* card */}
      <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-500">
          {tag}
        </span>
        <p className="mt-6 text-center text-3xl font-semibold text-gray-900">{prompt}</p>

        {revealed ? (
          <>
            <p className="mt-4 border-t border-gray-100 pt-4 text-center text-2xl text-indigo-700">{answer}</p>
            {card.item.example && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="mb-1.5 text-center text-xs font-medium uppercase tracking-wide text-gray-400">
                  Example
                </p>
                {/* Learning-language example with the Reader's hover/touch + selection translation,
                    available only here (after reveal). */}
                <div className="whitespace-pre-wrap text-center text-lg leading-relaxed text-gray-700">
                  <TranslatableText
                    text={card.item.example}
                    sourceLang="fi"
                    targetLang="en"
                    translationMode={TRANSLATION_MODES.BOTH}
                  />
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="mt-6 flex justify-center">
            <button
              onClick={onReveal}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Reveal{showShortcuts && <> <span className="opacity-70">(space)</span></>}
            </button>
          </div>
        )}
      </div>

      {/* grades */}
      {revealed && (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {GRADES.map(({ grade: g, label, className, key }) => (
            <button
              key={g}
              onClick={() => onGrade(g)}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${className}`}
            >
              {label}
              {showShortcuts && <span className="ml-1 hidden opacity-60 sm:inline">{key}</span>}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
