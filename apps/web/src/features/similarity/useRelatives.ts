import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useMemo, useState } from 'react';
import type { Relatives } from './compare';
import { comparisonCode, loadNational, loadRegional, setShown } from './load';
import { useComparison, wantsRegional } from './state';

/** Wait this long after the last edit before comparing, so that dragging and typing stay smooth. */
const SETTLE_MS = 180;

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
    setShown(settled);
  }, [settled]);
  const stage = filter === 'regional' || filter === 'city' ? comparison.regional : comparison.national;
  return useMemo(
    () => (stage === 'ready' && comparisonCode() ? comparisonCode()!.compare(settled, limit) : stage === 'failed' ? stage : 'waiting'),
    // `compare` reads the state for itself, so the answer depends on all of it.
    [comparison, stage, settled, limit],
  );
}

/** What to say instead of an answer. */
export const NO_ANSWER = {
  waiting: 'Comparing with real flags.',
  failed: 'The real flags could not be loaded. Check your connection, then reload the page.',
} as const;
