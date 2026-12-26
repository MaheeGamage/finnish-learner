'use client';

interface ChoiceProps<T extends string | number> {
  /** Read out by screen readers. */
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labelOf?: (value: T) => string;
}

/** Pick one of a few options, all visible. */
export default function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
  labelOf = String,
}: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-gray-100 p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            option === value ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {labelOf(option)}
        </button>
      ))}
    </div>
  );
}
