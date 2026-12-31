'use client';

import { useState } from 'react';
import { QuizCardView, type Grade, type QuizCard } from '@/modules/vocab-test';

const GRADED: Record<Grade, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

interface Props {
  quizCard: QuizCard;
  /** Set once graded. */
  grade?: Grade;
  onGrade: (grade: Grade) => void;
}

/** One of the reader's words that is due, graded exactly as on the Test page. */
export default function FlashcardView({ quizCard, grade, onGrade }: Props) {
  const [revealed, setRevealed] = useState(false);
  if (grade) {
    const { finnish, translation } = quizCard.item;
    return (
      <p className="rounded-2xl border border-gray-200 bg-white p-5 text-gray-700 shadow-sm" role="status">
        <span lang="fi" className="font-semibold text-gray-900">{finnish}</span>: {translation}
        <span className="ml-2 font-medium text-emerald-700">✓ {GRADED[grade]}</span>
      </p>
    );
  }
  return <QuizCardView card={quizCard} revealed={revealed} onReveal={() => setRevealed(true)} onGrade={onGrade} />;
}
