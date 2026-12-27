import { STAND_INS } from './standIns';
import type { EncodedFlag, ReferenceFlag, ReferenceKind } from './types';

/** Adds what a flag stands for, and what follows from the way it had to be drawn. */
export function complete(flag: EncodedFlag, kind: ReferenceKind, country?: string): ReferenceFlag {
  const { field, overlays, charges } = flag.doc;
  const bare = field.type === 'plain' && !overlays.length && !charges.length;
  return {
    ...flag,
    kind,
    ...(country ? { country } : {}),
    matchable: !(flag.simplified && bare),
    standIn: STAND_INS.has(flag.id),
  };
}

export const byId = (a: { id: string }, b: { id: string }): number => (a.id < b.id ? -1 : 1);
