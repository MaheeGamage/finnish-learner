'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import { fetchStory, saveStoryDone, type StoryPart, type StoryResponse } from '@/modules/story';

/** The story from the reader's sheet, `count` parts at a time, and marking them as read. */
export function useStory(enabled: boolean, count: number) {
  // Undefined while loading, null when the sheet can't be read.
  const [story, setStory] = useState<StoryResponse | null | undefined>(undefined);
  const [loadNumber, setLoadNumber] = useState(0);
  const saving = useRef(new Set<Promise<unknown>>());

  const load = useCallback(async () => {
    setStory(undefined);
    await Promise.all(saving.current); // or a part just marked as read would come back
    setStory(await fetchStory(count));
    setLoadNumber((n) => n + 1);
  }, [count]);

  const requested = useRef(false);
  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    void load();
  }, [enabled, load]);

  /** False when it couldn't be saved. The reader is told. */
  const saveDone = useCallback(async (part: StoryPart): Promise<boolean> => {
    const save = saveStoryDone(part);
    saving.current.add(save);
    const saved = await save;
    saving.current.delete(save);
    if (!saved) notify({ variant: 'error', message: 'Couldn’t save that. Tap Done again.', dedupeKey: 'story-done' });
    return saved;
  }, []);

  return {
    loading: enabled && story === undefined,
    /** Changes with every load. */
    loadNumber,
    parts: (enabled && story?.upNext) || [],
    /** The whole story has been read. */
    caughtUp: enabled && !!story?.caughtUp,
    saveDone,
    reload: load,
  };
}
