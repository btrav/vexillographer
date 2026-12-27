import type { ReferenceKind } from './types';

/*
 * How many flags `REFERENCE_FLAGS` holds. Kept apart from them, so that a page can say so without loading
 * them all. A test compares the two.
 */

export const REFERENCE_COUNTS: Readonly<Record<ReferenceKind, number>> = { national: 194, territory: 43, regional: 456, city: 154 };
/** Of those, the ones that are never offered as a match, because without their emblem only a plain field is left. */
export const UNMATCHABLE_COUNTS: Readonly<Record<ReferenceKind, number>> = { national: 1, territory: 0, regional: 23, city: 3 };
export const REFERENCE_COUNT = 847;
