'use client';

import type { AddStatus } from '../hooks/useAddWords';

interface AddButtonProps {
  baseForm: string;
  status?: AddStatus;
  /** False until the base form is known, so the wrong form can't be added. */
  ready: boolean;
  onAdd: () => void;
}

/** Adds one word to the sheet, or says that it's there. */
export default function AddButton({ baseForm, status, ready, onAdd }: AddButtonProps) {
  if (status === 'saved' || status === 'exists') {
    return (
      <span role="status" className="whitespace-nowrap text-xs font-medium text-emerald-700">
        {status === 'saved' ? '✓ Added' : '✓ In sheet'}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={!ready || status === 'adding'}
      aria-label={`Add ${baseForm} to your sheet`}
      className="rounded-lg border border-indigo-300 px-3 py-1.5 text-xs font-medium text-indigo-600
        transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {status === 'adding' ? 'Adding…' : 'Add'}
    </button>
  );
}
