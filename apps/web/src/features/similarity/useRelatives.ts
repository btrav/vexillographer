import { findRelatives, prepareReference, verdict, type FlagDoc, type Relative, type Verdict } from '@flag-maker/flag-core';
import { useEffect, useMemo, useState } from 'react';

/** Wait this long after the last edit before comparing, so that dragging and typing stay smooth. */
const SETTLE_MS = 180;
/** Preparing the reference set is done in slices of this length, between frames. */
const SLICE_MS = 8;

export interface Relatives {
  verdict: Verdict;
  list: Relative[];
}

function useReferenceReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let timer = 0;
    const step = () => {
      if (prepareReference(SLICE_MS)) setReady(true);
      else timer = window.setTimeout(step, 0);
    };
    step();
    return () => window.clearTimeout(timer);
  }, []);
  return ready;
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

/** Null until the reference set is ready. While the flag is being edited, the previous answer stays. */
export function useRelatives(doc: FlagDoc, limit: number): Relatives | null {
  const ready = useReferenceReady();
  const settled = useSettled(doc);
  return useMemo(
    () => (ready ? { verdict: verdict(settled), list: findRelatives(settled, { limit }) } : null),
    [ready, settled, limit],
  );
}
