'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchLookups, saveLog, type LogEntry, type Lookup } from '@/modules/learning-log';
import { notify } from '@/modules/notifications';

/** Entries wait this long for more, so a few quick taps are one request. */
const SAVE_DELAY_MS = 2000;
/** At most this many wait or go together. More only pile up when saving keeps failing. */
const MAX_WAITING = 50;

const startOfToday = (): Date => new Date(new Date().setHours(0, 0, 0, 0));

/** Keeps the reader's log, and brings back what they looked up earlier today, on any device. */
export function useLog() {
  const [lookupsToday, setLookupsToday] = useState<Lookup[]>([]);
  const waiting = useRef<LogEntry[]>([]);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const entries = waiting.current;
    if (entries.length === 0) return;
    waiting.current = [];
    if (await saveLog(entries)) return;
    // They go along with the next ones.
    waiting.current = [...entries, ...waiting.current].slice(-MAX_WAITING);
    notify({ variant: 'error', message: 'Couldn’t save to your log. It will be tried again.', dedupeKey: 'log' });
  }, []);

  const log = useCallback(
    (entry: Omit<LogEntry, 'date'>) => {
      waiting.current = [...waiting.current, { ...entry, date: new Date().toISOString() }].slice(-MAX_WAITING);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush],
  );

  useEffect(() => {
    let current = true;
    void fetchLookups(startOfToday()).then((lookups) => {
      if (current) setLookupsToday(lookups);
    });
    // Closing the page, switching app and going to another page here all save what is waiting.
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      current = false;
      document.removeEventListener('visibilitychange', onHide);
      void flush();
    };
  }, [flush]);

  return { log, lookupsToday };
}
