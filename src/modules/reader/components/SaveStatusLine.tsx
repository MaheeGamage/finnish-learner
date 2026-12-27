import type { SaveStatus } from '@/modules/vocab-store';
import type { WordSave } from '../saveWord';

const MESSAGE: Record<SaveStatus, (word: string) => string> = {
    saved: (word) => `✓ Saved “${word}”`,
    exists: (word) => `✓ “${word}” is already in your sheet`,
    disabled: () => 'Not saved: saving is switched off',
    'no-sheet': () => 'Not saved: no sheet connected',
    'signed-out': () => 'Not saved: sign in again',
    failed: () => 'Not saved: something went wrong',
};

/** Whether the word reached the user's sheet, and if not, why. Styled for a dark surface. */
export default function SaveStatusLine({ save }: { save: WordSave | null }) {
    const done = save?.status === 'saved' || save?.status === 'exists';
    return (
        <span className={`block text-xs mt-0.5 leading-snug ${done ? 'text-emerald-300' : 'text-gray-400'}`}>
            {save ? MESSAGE[save.status](save.word) : 'Saving…'}
        </span>
    );
}
