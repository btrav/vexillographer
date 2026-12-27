import { FROM_FIXTURES } from './fromFixtures';
import { NATIONS } from './nations';
import { TERRITORIES } from './territories';
import type { ReferenceFlag } from './types';

export type { ReferenceFlag, ReferenceProvenance } from './types';
export { REFERENCE_COUNT } from './count';
export { REFERENCE_PROVENANCE } from './provenance';

/** National and territorial flags as flag documents, in order of id. None has been reviewed by a person yet. */
export const REFERENCE_FLAGS: readonly ReferenceFlag[] = [...FROM_FIXTURES, ...NATIONS, ...TERRITORIES].sort((a, b) =>
  a.id < b.id ? -1 : 1,
);

/** Flags left out on purpose, with the reason. */
export const REFERENCE_SKIPPED: ReadonlyArray<{ name: string; reason: string }> = [
  { name: 'Nepal', reason: 'It is not a rectangle, and flag documents are.' },
  { name: 'the U.S. Virgin Islands', reason: 'Without its eagle and letters it is a plain white field.' },
  { name: 'Sint Eustatius', reason: 'Its four edged blue panels cannot be drawn with the available parts.' },
  { name: 'the British Indian Ocean Territory', reason: 'The number and order of its wavy stripes still have to be confirmed.' },
  { name: 'the French Southern and Antarctic Lands', reason: 'Its monogram is made of letters, which flag documents cannot hold.' },
];

const byId = new Map(REFERENCE_FLAGS.map((f) => [f.id, f]));
export const getReferenceFlag = (id: string): ReferenceFlag | undefined => byId.get(id);
