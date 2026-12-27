import { byId } from './complete';
import { NATIONAL_FLAGS } from './national';
import { SUBNATIONAL_FLAGS } from './regional';
import { SKIPPED_AMERICAS_OCEANIA } from './regional-americas-oceania';
import { SKIPPED_ASIA_AFRICA_EEUROPE } from './regional-asia-africa-east-europe';
import { SKIPPED_CENTRAL_EUROPE } from './regional-central-europe';
import { SKIPPED_US } from './regional-us';
import { SKIPPED_WSN_EUROPE } from './regional-west-south-north-europe';
import type { ReferenceFlag } from './types';

export type { ReferenceFlag, ReferenceKind, ReferenceProvenance } from './types';
export { REFERENCE_COUNT, REFERENCE_COUNTS, UNMATCHABLE_COUNTS } from './count';
export { DUPLICATE_DESIGNS } from './duplicates';
export { NATIONAL_FLAGS } from './national';
export { REFERENCE_PROVENANCE } from './provenance';
export { SUBNATIONAL_FLAGS } from './regional';

/** Every comparison flag as a flag document, in order of id. None has been reviewed by a person yet. */
export const REFERENCE_FLAGS: readonly ReferenceFlag[] = [...NATIONAL_FLAGS, ...SUBNATIONAL_FLAGS].sort(byId);

/** Flags left out on purpose, with the reason. */
export const REFERENCE_SKIPPED: ReadonlyArray<{ name: string; reason: string }> = [
  { name: 'Nepal', reason: 'It is not a rectangle, and flag documents are.' },
  { name: 'the U.S. Virgin Islands', reason: 'Without its eagle and letters it is a plain white field.' },
  { name: 'Sint Eustatius', reason: 'Its four edged blue panels cannot be drawn with the available parts.' },
  { name: 'the British Indian Ocean Territory', reason: 'The number and order of its wavy stripes still have to be confirmed.' },
  { name: 'the French Southern and Antarctic Lands', reason: 'Its monogram is made of letters, which flag documents cannot hold.' },
  ...SKIPPED_US,
  ...SKIPPED_AMERICAS_OCEANIA,
  ...SKIPPED_CENTRAL_EUROPE,
  ...SKIPPED_WSN_EUROPE,
  ...SKIPPED_ASIA_AFRICA_EEUROPE,
];

const byFlagId = new Map(REFERENCE_FLAGS.map((f) => [f.id, f]));
export const getReferenceFlag = (id: string): ReferenceFlag | undefined => byFlagId.get(id);
