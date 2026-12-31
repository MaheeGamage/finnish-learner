'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import { fetchSheetFeed, saveItemDone, type ItemRef, type SheetFeedResponse } from '@/modules/sheet-feed';

/** The feed from the reader's sheet, up to `count` texts at a time, and marking items as done. */
export function useSheetFeed(enabled: boolean, count: number) {
  // Undefined while loading, null when the sheet can't be read.
  const [feed, setFeed] = useState<SheetFeedResponse | null | undefined>(undefined);
  const [loadNumber, setLoadNumber] = useState(0);
  const saving = useRef(new Set<Promise<unknown>>());

  const load = useCallback(async () => {
    setFeed(undefined);
    await Promise.all(saving.current); // or an item just done would come back
    setFeed(await fetchSheetFeed(count));
    setLoadNumber((n) => n + 1);
  }, [count]);

  const requested = useRef(false);
  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    void load();
  }, [enabled, load]);

  /** False when it couldn't be saved. The reader is told. */
  const saveDone = useCallback(async ({ rowNumber, id }: ItemRef, answer?: string): Promise<boolean> => {
    const save = saveItemDone({ rowNumber, id, answer });
    saving.current.add(save);
    const saved = await save;
    saving.current.delete(save);
    if (!saved) {
      notify({
        variant: 'error',
        message: answer ? 'Couldn’t save that in your feed, so it will come back.' : 'Couldn’t save that. Tap Done again.',
        dedupeKey: 'feed-done',
      });
    }
    return saved;
  }, []);

  return {
    loading: enabled && feed === undefined,
    /** Changes with every load. */
    loadNumber,
    items: (enabled && feed?.upNext) || [],
    /** Everything in the sheet's feed is done. */
    caughtUp: enabled && !!feed?.caughtUp,
    saveDone,
    reload: load,
  };
}
