'use client';

import { useEffect, useState } from 'react';
import { meaningOf, lookupWord } from '@/modules/reader';
import { fetchSavedWords, saveVocab, type SaveStatus } from '@/modules/vocab-store';
import { useBaseForms } from './useBaseForms';

export type AddStatus = SaveStatus | 'adding';

const PROBLEM: Partial<Record<AddStatus, string>> = {
  disabled: 'saving is switched off.',
  'no-sheet': 'connect a sheet in the top bar first.',
  'signed-out': 'sign in again, then retry.',
  failed: 'something went wrong. Try again.',
};

/** Lets the user pick which of the `met` words go into their sheet, in their base form (decision 006). */
export function useAddWords(met: readonly string[], sourceLang: 'en' | 'fi', targetLang: 'en' | 'fi') {
  const baseForms = useBaseForms(met, sourceLang);
  // Both by lowercase base form, so adding "menimme" also marks "menen" as added.
  const [statuses, setStatuses] = useState<Record<string, AddStatus>>({});
  const [inSheet, setInSheet] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    void fetchSavedWords().then((saved) => {
      if (current) setInSheet(saved);
    });
    return () => {
      current = false;
    };
  }, []);

  /** True once the word is in the sheet. */
  const add = async (baseForm: string, sentence?: string): Promise<boolean> => {
    const update = (status: AddStatus) => {
      setStatuses((prev) => ({ ...prev, [baseForm.toLowerCase()]: status }));
      setProblem(PROBLEM[status] ? `Couldn’t add “${baseForm}”: ${PROBLEM[status]}` : null);
      return status === 'saved' || status === 'exists';
    };
    update('adding');
    try {
      // Looked up afresh: "menimme" is "we went", which would be wrong next to "mennä".
      const meaning = meaningOf(await lookupWord(baseForm, sourceLang, targetLang));
      if (!meaning) return update('failed');
      const example = sentence === baseForm ? undefined : sentence;
      return update(await saveVocab(baseForm, meaning, sourceLang, targetLang, example));
    } catch {
      return update('failed');
    }
  };

  const statusOf = (baseForm: string): AddStatus | undefined => {
    const key = baseForm.toLowerCase();
    return statuses[key] ?? (inSheet.has(key) ? 'exists' : undefined);
  };

  return { baseForms, statusOf, add, problem };
}
