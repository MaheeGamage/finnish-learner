'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import { fetchStory, saveStoryProgress, type Progress, type StoryPart, type StoryResponse } from '@/modules/story';

/** The story from the reader's sheet: the part to read now, and saving how far they got. */
export function useStory(enabled: boolean) {
  // Undefined while loading, null when the sheet can't be read.
  const [story, setStory] = useState<StoryResponse | null | undefined>(undefined);
  const part = (enabled && story?.upNext[0]) || null;

  // Saves go one at a time and in order, so "finished" can't be overtaken by an earlier place.
  const saves = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    setStory(undefined);
    await saves.current; // or the part just finished would come back as unread
    setStory(await fetchStory());
  }, []);

  const requested = useRef(false);
  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    void load();
  }, [enabled, load]);

  const reached = useRef<{ part: StoryPart; card: number } | null>(null);
  const save = useCallback((current: StoryPart, progress: Progress) => {
    const card = progress === 'done' ? Infinity : progress.card;
    const before = reached.current?.part === current ? reached.current.card : current.place;
    if (card <= before) return;
    reached.current = { part: current, card };
    saves.current = saves.current.then(async () => {
      if (await saveStoryProgress(current, progress)) return;
      notify({ variant: 'error', message: 'Couldn’t save your place in the story', dedupeKey: 'story-place' });
    });
  }, []);

  return {
    loading: enabled && story === undefined,
    part,
    next: story?.upNext[1] ?? null,
    /** The whole story has been read. */
    caughtUp: enabled && !!story?.caughtUp,
    save,
    reload: load,
  };
}
