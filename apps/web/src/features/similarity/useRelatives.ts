import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useMemo, useState } from 'react';
import { whenIdle } from '../../ui/later';
import type { Relatives } from './compare';
import { getComparison, setComparison, useComparison, wantsRegional } from './state';

/** Wait this long after the last edit before comparing, so that dragging and typing stay smooth. */
const SETTLE_MS = 180;
/** Preparing the reference set is done in slices of this length, between frames. */
const SLICE_MS = 6;

type Code = typeof import('./compare');
let code: Code | undefined;
/** The flag the page shows, for `held`. */
let shown: FlagDoc | null = null;

/** Runs a job in slices until it says it is done, and lets the page breathe between them. */
const inSlices = (slice: () => boolean) =>
  new Promise<void>((resolve, reject) => {
    const step = () => {
      try {
        if (slice()) resolve();
        else setTimeout(step, 0);
      } catch (error) {
        reject(error);
      }
    };
    step();
  });

let national: Promise<void> | undefined;
/** Countries and territories come after the editor, on their own. A failed download can be tried again. */
const loadNational = (): Promise<void> =>
  (national ??= import('./compare')
    .then(async (loaded) => {
      await inSlices(() => loaded.prepareReference(SLICE_MS));
      code = loaded;
      setComparison({ national: 'ready' });
    })
    .catch(() => {
      national = undefined;
      setComparison({ national: 'failed' });
    }));

let regional: Promise<void> | undefined;
/** Regions and cities are most of the set. They follow once the first verdict is there and the browser is idle. */
const loadRegional = (): Promise<void> =>
  (regional ??= loadNational()
    .then(async () => {
      if (!code) throw new Error('The comparison did not load.');
      const { prepareReference } = code;
      // Someone who asked for regions or cities alone is waiting for them.
      if (getComparison().filter === 'all') await new Promise<void>(whenIdle);
      const { SUBNATIONAL_FLAGS } = await import('./regional');
      await inSlices(() => prepareReference(SLICE_MS, SUBNATIONAL_FLAGS));
      setComparison({ regional: 'ready', held: shown });
    })
    .catch(() => {
      regional = undefined;
      setComparison({ regional: 'failed' });
    }));

// Fetched as soon as this file runs, not after the first paint.
if (typeof window !== 'undefined') void loadNational();

function useSettled(doc: FlagDoc): FlagDoc {
  const [settled, setSettled] = useState(doc);
  useEffect(() => {
    if (doc === settled) return;
    const timer = window.setTimeout(() => setSettled(doc), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [doc, settled]);
  return settled;
}

/**
 * 'waiting' until there is something to compare with. While the flag is being edited, the previous answer stays.
 * With the filter on all flags, the answer starts from countries and territories and takes in the rest when it arrives.
 */
export function useRelatives(doc: FlagDoc, limit: number): Relatives | 'waiting' | 'failed' {
  const comparison = useComparison();
  const settled = useSettled(doc);
  const { filter } = comparison;
  useEffect(() => {
    void loadNational();
    if (wantsRegional(filter)) void loadRegional();
  }, [filter]);
  useEffect(() => {
    shown = settled;
  }, [settled]);
  const stage = filter === 'regional' || filter === 'city' ? comparison.regional : comparison.national;
  return useMemo(
    () => (stage === 'ready' && code ? code.compare(settled, limit) : stage === 'failed' ? stage : 'waiting'),
    // `compare` reads the state for itself, so the answer depends on all of it.
    [comparison, stage, settled, limit],
  );
}

/** What to say instead of an answer. */
export const NO_ANSWER = {
  waiting: 'Comparing with real flags.',
  failed: 'The real flags could not be loaded. Check your connection, then reload the page.',
} as const;
