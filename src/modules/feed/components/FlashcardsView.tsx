'use client';

import { useState } from 'react';
import { AddButton, useAddWords } from '@/modules/session-history';
import { QuizCardView, type Grade, type QuizCard } from '@/modules/vocab-test';
import Card from './Card';

const GRADED: Record<Grade, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

interface Props {
  quizCards: QuizCard[];
  gradeOf: (quizCard: QuizCard) => Grade | undefined;
  onGrade: (quizCard: QuizCard, grade: Grade) => void;
  /** Words asked for that aren't in the sheet. */
  missing: string[];
  onAdded: (word: string) => void;
  /** Leaves the missing words out. */
  onSkip: () => void;
}

/** One or more of the reader's words, one after the other, graded exactly as on the Test page. */
export default function FlashcardsView({ quizCards, gradeOf, onGrade, missing, onAdded, onSkip }: Props) {
  const index = quizCards.findIndex((quizCard) => !gradeOf(quizCard));
  const current = quizCards[index];
  return (
    <div className="space-y-4">
      {current && (
        <div>
          {quizCards.length > 1 && (
            <p className="mb-2 text-sm text-gray-600">
              Word {index + 1} of {quizCards.length}
            </p>
          )}
          <Flashcard key={current.item.rowNumber} quizCard={current} onGrade={(grade) => onGrade(current, grade)} />
        </div>
      )}
      {!current && quizCards.length > 0 && (
        <ul className="space-y-1 rounded-2xl border border-gray-200 bg-white p-5 text-gray-700 shadow-sm" role="status">
          {quizCards.map((quizCard) => (
            <li key={quizCard.item.rowNumber}>
              <span lang="fi" className="font-semibold text-gray-900">{quizCard.item.finnish}</span>: {quizCard.item.translation}
              <span className="ml-2 font-medium text-emerald-700">✓ {GRADED[gradeOf(quizCard) ?? 'good']}</span>
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && <MissingWords words={missing} onAdded={onAdded} onSkip={onSkip} />}
    </div>
  );
}

function Flashcard({ quizCard, onGrade }: { quizCard: QuizCard; onGrade: (grade: Grade) => void }) {
  const [revealed, setRevealed] = useState(false);
  return <QuizCardView card={quizCard} revealed={revealed} onReveal={() => setRevealed(true)} onGrade={onGrade} />;
}

/** Words the feed asks for that aren't in the sheet. One that is added can be practised at once. */
function MissingWords({ words, onAdded, onSkip }: { words: string[]; onAdded: (word: string) => void; onSkip: () => void }) {
  const { statusOf, add, problem } = useAddWords(words, 'fi', 'en');
  return (
    <Card>
      <p className="text-gray-700">
        {words.length === 1 ? 'This word isn’t' : 'These words aren’t'} in your sheet yet. Add {words.length === 1 ? 'it' : 'them'} to practise now.
      </p>
      {problem && <p role="alert" className="mt-2 text-sm text-red-700">{problem}</p>}
      <ul className="mt-2 divide-y divide-gray-100">
        {words.map((word) => (
          <li key={word} className="flex items-center justify-between gap-3 py-2">
            <span lang="fi" className="font-medium text-gray-900">{word}</span>
            {/* Added as written, since that is the word the feed looks for. */}
            <AddButton
              baseForm={word}
              status={statusOf(word)}
              ready
              onAdd={async () => {
                if (await add(word)) onAdded(word);
              }}
            />
          </li>
        ))}
      </ul>
      <button type="button" onClick={onSkip} className="mt-2 py-2 font-medium text-indigo-700 hover:underline">
        Skip
      </button>
    </Card>
  );
}
