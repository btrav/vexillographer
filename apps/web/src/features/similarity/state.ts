import type { FlagDoc, ReferenceKind } from '@vexillographer/flag-core';
import { useSyncExternalStore } from 'react';

/** What the visitor wants to compare with. */
export type Filter = 'all' | 'national' | 'regional' | 'city';

export const FILTERS: ReadonlyArray<[Filter, string]> = [
  ['all', 'All flags'],
  ['national', 'Countries and territories'],
  ['regional', 'Regions'],
  ['city', 'Cities'],
];
export const KINDS: Record<Filter, readonly ReferenceKind[]> = {
  all: ['national', 'territory', 'regional', 'city'],
  national: ['national', 'territory'],
  regional: ['regional'],
  city: ['city'],
};

export type Stage = 'waiting' | 'ready' | 'failed';

export interface ComparisonState {
  filter: Filter;
  /** Flags of countries and territories, and the code that compares. */
  national: Stage;
  /** Flags of regions and cities, which come later and on their own. */
  regional: Stage;
  /**
   * The flag that was on show when the regions and cities arrived. Its verdict stays as it was, unless one of
   * them is a closer match, so that the page does not change its mind for nothing.
   */
  held: FlagDoc | null;
}

const KEY = 'vexillographer:compare-with';
const readFilter = (): Filter => {
  try {
    const saved = localStorage.getItem(KEY);
    return FILTERS.find(([id]) => id === saved)?.[0] ?? 'all';
  } catch {
    return 'all';
  }
};

let state: ComparisonState = { filter: readFilter(), national: 'waiting', regional: 'waiting', held: null };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const getComparison = (): ComparisonState => state;
export const setComparison = (change: Partial<ComparisonState>): void => {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
};
export const useComparison = (): ComparisonState => useSyncExternalStore(subscribe, getComparison);

export function setFilter(filter: Filter): void {
  setComparison({ filter, held: null });
  try {
    localStorage.setItem(KEY, filter);
  } catch {
    // Storage can be blocked. The choice then lasts for this visit only.
  }
}

/** Whether a filter needs the regions and cities. */
export const wantsRegional = (filter: Filter): boolean => filter !== 'national';
/** The kinds an answer rests on right now. */
export const kindsCompared = ({ filter, regional }: ComparisonState): readonly ReferenceKind[] =>
  regional === 'ready' ? KINDS[filter] : KINDS[filter].filter((kind) => KINDS.national.includes(kind));
