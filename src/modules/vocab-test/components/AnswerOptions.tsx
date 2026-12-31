'use client';

interface AnswerOptionsProps {
  options: string[];
  answer: string;
  /** The chosen option, once answered. */
  chosen?: string;
  onChoose: (option: string) => void;
  /** Language of the options, for screen readers and hyphenation. */
  lang?: 'fi' | 'en';
}

function optionStyle(option: string, answer: string, chosen?: string): string {
  if (chosen === undefined) return 'border-gray-200 text-gray-800 hover:border-indigo-400 hover:bg-indigo-50';
  if (option === answer) return 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-800';
  if (option === chosen) return 'border-red-400 bg-red-50 text-red-800';
  return 'border-gray-200 text-gray-500';
}

/** One right answer among several. Shows which it was once one is chosen. */
export default function AnswerOptions({ options, answer, chosen, onChoose, lang }: AnswerOptionsProps) {
  return (
    <div className="grid gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          lang={lang}
          disabled={chosen !== undefined}
          onClick={() => onChoose(option)}
          className={`rounded-xl border px-4 py-3 text-left transition-colors ${optionStyle(option, answer, chosen)}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
