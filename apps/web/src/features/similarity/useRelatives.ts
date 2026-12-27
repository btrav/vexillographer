import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useMemo, useState } from 'react';
import type { Relatives } from './compare';

/** Wait this long after the last edit before comparing, so that dragging and typing stay smooth. */
const SETTLE_MS = 180;
/** Preparing the reference set is done in slices of this length, between frames. */
const SLICE_MS = 8;

type Comparison = typeof import('./compare');
let comparison: Promise<Comparison> | undefined;
/** The reference set is large, so it comes after the editor, on its own. */
const loadComparison = (): Promise<Comparison> =>
  (comparison ??= import('./compare').catch((error: unknown) => {
    comparison = undefined;
    throw error;
  }));
// Fetched as soon as this file runs, not after the first paint.
if (typeof window !== 'undefined') loadComparison().catch(() => {});

function useComparison(): Comparison | 'waiting' | 'failed' {
  const [state, setState] = useState<Comparison | 'waiting' | 'failed'>('waiting');
  useEffect(() => {
    let timer = 0;
    let current = true;
    loadComparison().then(
      (loaded) => {
        const step = () => {
          if (!current) return;
          if (loaded.prepareReference(SLICE_MS)) setState(loaded);
          else timer = window.setTimeout(step, 0);
        };
        step();
      },
      () => current && setState('failed'),
    );
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, []);
  return state;
}

function useSettled(doc: FlagDoc): FlagDoc {
  const [settled, setSettled] = useState(doc);
  useEffect(() => {
    if (doc === settled) return;
    const timer = window.setTimeout(() => setSettled(doc), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [doc, settled]);
  return settled;
}

/** 'waiting' until the reference set is ready. While the flag is being edited, the previous answer stays. */
export function useRelatives(doc: FlagDoc, limit: number): Relatives | 'waiting' | 'failed' {
  const comparison = useComparison();
  const settled = useSettled(doc);
  return useMemo(
    () => (typeof comparison === 'string' ? comparison : comparison.compare(settled, limit)),
    [comparison, settled, limit],
  );
}

/** What to say instead of an answer. */
export const NO_ANSWER = {
  waiting: 'Comparing with real flags.',
  failed: 'The real flags could not be loaded. Check your connection, then reload the page.',
} as const;
