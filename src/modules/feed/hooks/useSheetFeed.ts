'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import { fetchSheetFeed, saveItemProgress, type ItemRef, type SheetFeedResponse } from '@/modules/sheet-feed';

/** The feed from the reader's sheet, up to `count` texts at a time, and marking items as done. */
export function useSheetFeed(enabled: boolean, count: number) {
  // Undefined while loading, null when the sheet can't be read.
  const [feed, setFeed] = useState<SheetFeedResponse | null | undefined>(undefined);
  const [loadNumber, setLoadNumber] = useState(0);
  // Saved one by one, so an earlier answer never replaces a later one.
  const lastSave = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    setFeed(undefined);
    await lastSave.current; // or an item just done would come back
    setFeed(await fetchSheetFeed(count));
    setLoadNumber((n) => n + 1);
  }, [count]);

  const requested = useRef(false);
  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    void load();
  }, [enabled, load]);

  /** Marks an item as done, or saves an answer on the way there. False when it couldn't be saved: the reader is told. */
  const save = useCallback(async ({ rowNumber, id }: ItemRef, done: boolean, answer?: string): Promise<boolean> => {
    const saving = lastSave.current.then(() => saveItemProgress({ rowNumber, id, done, answer }));
    lastSave.current = saving;
    const saved = await saving;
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
    save,
    reload: load,
  };
}
