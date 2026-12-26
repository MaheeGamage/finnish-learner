'use client';

import { useState } from 'react';
import { QuizCardView, type Grade, type QuizCard } from '@/modules/vocab-test';

interface Props {
  quizCard: QuizCard;
  /** Set once graded. */
  grade?: Grade;
  onGrade: (grade: Grade) => void;
}

/** One saved word that is due, graded exactly as on the Test page. */
export default function ReviewCardView({ quizCard, grade, onGrade }: Props) {
  const [revealed, setRevealed] = useState(false);
  if (grade) {
    const { finnish, translation } = quizCard.item;
    return (
      <p className="rounded-2xl border border-gray-200 bg-white p-5 text-gray-700 shadow-sm" role="status">
        <span lang="fi" className="font-semibold text-gray-900">{finnish}</span>: {translation}. Reviewed.
      </p>
    );
  }
  return (
    <section>
      <p className="mb-2 text-sm text-gray-600">From your saved words</p>
      <QuizCardView card={quizCard} revealed={revealed} onReveal={() => setRevealed(true)} onGrade={onGrade} />
    </section>
  );
}
