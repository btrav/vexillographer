import { byId, complete } from './complete';
import { FROM_FIXTURES } from './fromFixtures';
import { NATIONS } from './nations';
import { TERRITORIES } from './territories';
import type { ReferenceFlag } from './types';

/** The only core fixture that is not a sovereign state. England and Wales are among the territories too. */
const TERRITORY_FIXTURES = new Set(['scotland']);

/** Flags of countries and territories, in order of id. */
export const NATIONAL_FLAGS: readonly ReferenceFlag[] = [
  ...FROM_FIXTURES.map((f) => complete(f, TERRITORY_FIXTURES.has(f.id) ? 'territory' : 'national')),
  ...NATIONS.map((f) => complete(f, 'national')),
  ...TERRITORIES.map((f) => complete(f, 'territory')),
].sort(byId);
