import { findRelatives, getReferenceFlag, verdict, type FlagDoc, type Relative, type Verdict } from '@vexillographer/flag-core';

export { prepareReference } from '@vexillographer/flag-core';

export interface ListedRelative extends Relative {
  /** Set when the country flies more than one version of its flag. */
  versionNote?: string;
}

export interface Relatives {
  verdict: Verdict;
  list: ListedRelative[];
}

/** Everything the panels say about a flag's relatives. This file brings in the whole reference set: load it with `import()`. */
export const compare = (doc: FlagDoc, limit: number): Relatives => ({
  verdict: verdict(doc),
  list: findRelatives(doc, { limit }).map((r) => {
    const versionNote = getReferenceFlag(r.id)?.versionNote;
    return versionNote ? { ...r, versionNote } : r;
  }),
});
