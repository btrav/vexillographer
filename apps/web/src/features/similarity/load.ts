import type { FlagDoc } from '@vexillographer/flag-core';
import { whenIdle } from '../../ui/later';
import { getComparison, setComparison } from './state';

/** Preparing the reference set is done in slices of this length, between frames; the longer one once somebody waits for it. */
const SLICE_MS = 6;
const HURRIED_SLICE_MS = 24;
let sliceMs = SLICE_MS;

type Code = typeof import('./compare');
let code: Code | undefined;
/** The code that compares, once the flags of countries and territories are ready. */
export const comparisonCode = (): Code | undefined => code;
/** The flag the page shows, for `held`. */
let shown: FlagDoc | null = null;
export const setShown = (doc: FlagDoc): void => {
  shown = doc;
};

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
export const loadNational = (): Promise<void> =>
  (national ??= import('./compare')
    .then(async (loaded) => {
      await inSlices(() => loaded.prepareReference(sliceMs));
      code = loaded;
      setComparison({ national: 'ready' });
    })
    .catch(() => {
      national = undefined;
      setComparison({ national: 'failed' });
    }));

/** Settled when someone cannot wait for an idle browser. */
let hurry!: () => void;
const hurried = new Promise<void>((resolve) => (hurry = resolve));

let regional: Promise<void> | undefined;
/** Regions and cities are most of the set. They follow once the first verdict is there and the browser is idle. */
export const loadRegional = (): Promise<void> =>
  (regional ??= loadNational()
    .then(async () => {
      if (!code) throw new Error('The comparison did not load.');
      const { prepareReference } = code;
      // Someone who asked for regions or cities alone is waiting for them.
      if (getComparison().filter === 'all') await Promise.race([new Promise<void>(whenIdle), hurried]);
      const { SUBNATIONAL_FLAGS } = await import('./regional');
      await inSlices(() => prepareReference(sliceMs, SUBNATIONAL_FLAGS));
      setComparison({ regional: 'ready', held: shown });
    })
    .catch(() => {
      regional = undefined;
      setComparison({ regional: 'failed' });
    }));

type TwinCheck = (doc: FlagDoc) => boolean;

/** The check for twins of real flags, when every flag is already here. "Surprise me" then needs no wait. */
export const readyTwinCheck = (): TwinCheck | undefined => (getComparison().regional === 'ready' ? code?.isTwin : undefined);

/** Long enough for a slow connection, short enough for someone who has pressed a button. */
const PATIENCE_MS = 3000;

/**
 * The check for twins of real flags, regions and cities included whatever the filter says. Offline, or when they take too
 * long, it goes by what has loaded: countries and territories alone, or nothing at all if even those are missing. A random
 * flag that might resemble a city's is better than a button that does nothing.
 */
export async function loadTwinCheck(): Promise<TwinCheck> {
  hurry();
  sliceMs = HURRIED_SLICE_MS;
  // Neither of these ever rejects: a failure is recorded, and the next call tries again.
  await Promise.race([loadRegional(), new Promise<void>((resolve) => setTimeout(resolve, PATIENCE_MS))]);
  return code?.isTwin ?? (() => false);
}

// Fetched as soon as this file runs, not after the first paint.
if (typeof window !== 'undefined') void loadNational();
