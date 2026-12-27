import { groupRelatives, verdict, type FlagDoc, type RelativeGroup, type Verdict } from '@vexillographer/flag-core';
import { getComparison, KINDS, kindsCompared } from './state';

export { isTwin, prepareReference } from '@vexillographer/flag-core';

export interface Relatives {
  verdict: Verdict;
  groups: RelativeGroup[];
}

/** The verdict on show: the one line under the flag, and the same one on the card for sharing. */
export function currentVerdict(doc: FlagDoc): Verdict {
  const comparison = getComparison();
  const found = verdict(doc, { kinds: kindsCompared(comparison) });
  if (comparison.filter !== 'all' || comparison.held !== doc) return found;
  const before = verdict(doc, { kinds: KINDS.national });
  return found.closeness > before.closeness ? found : before;
}

/** Everything the panels say about a flag's relatives. This file brings in the national flags: load it with `import()`. */
export const compare = (doc: FlagDoc, limit: number): Relatives => ({
  verdict: currentVerdict(doc),
  groups: groupRelatives(doc, { limit, kinds: kindsCompared(getComparison()) }),
});
