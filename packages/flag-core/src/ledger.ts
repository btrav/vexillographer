/**
 * Where every charge and fixture comes from. Written by hand on purpose: the test in
 * test/ledger.test.ts fails when something is added to the library without an entry here.
 */
export interface LedgerEntry {
  kind: 'charge' | 'fixture';
  id: string;
  author: string;
  source: string;
  license: string;
  /** True until a person has checked the facts (colors, proportions, license). */
  needsReview: boolean;
}

const drawn = (id: string): LedgerEntry => ({
  kind: 'charge',
  id,
  author: 'project',
  source: 'drawn for this project',
  license: 'CC0-1.0',
  needsReview: false,
});

const national = (id: string): LedgerEntry => ({
  kind: 'fixture',
  id,
  author: 'project',
  source: 'encoded by hand from public specifications',
  license: 'CC0-1.0 for the encoding; status of the flag design itself not yet checked',
  needsReview: true,
});

export const LEDGER: readonly LedgerEntry[] = [
  drawn('star-5'),
  drawn('star-6'),
  drawn('star-7'),
  drawn('star-8'),
  drawn('star-12'),
  drawn('disc'),
  drawn('ring'),
  drawn('crescent'),
  drawn('crescent-star'),
  drawn('sun'),
  drawn('rising-sun'),
  drawn('maple-leaf'),
  drawn('trefoil'),
  drawn('fleur-de-lis'),
  drawn('conifer'),
  drawn('tree'),
  drawn('wheat-ear'),
  drawn('eagle'),
  drawn('bird'),
  drawn('fish'),
  drawn('scallop'),
  drawn('mountain'),
  drawn('waves'),
  drawn('ship'),
  drawn('anchor'),
  drawn('tower'),
  drawn('crown'),
  drawn('key'),
  drawn('sword'),
  drawn('cog'),
  drawn('wheel'),
  drawn('heart'),
  drawn('cross'),
  drawn('triangle'),
  drawn('diamond'),
  drawn('square'),

  national('france'),
  national('germany'),
  national('italy'),
  national('ireland'),
  national('cote-divoire'),
  national('romania'),
  national('chad'),
  national('nigeria'),
  national('netherlands'),
  national('austria'),
  national('spain'),
  national('thailand'),
  national('indonesia'),
  national('monaco'),
  national('poland'),
  national('ukraine'),
  national('japan'),
  national('bangladesh'),
  national('vietnam'),
  national('switzerland'),
  national('denmark'),
  national('sweden'),
  national('finland'),
  national('norway'),
  national('iceland'),
  national('scotland'),
  national('jamaica'),
  national('czechia'),
  national('tanzania'),
  national('trinidad-and-tobago'),
  national('south-africa'),
  national('guyana'),
  national('bahrain'),
  national('qatar'),
  national('panama'),
  national('greece'),
  national('united-states'),
  national('united-kingdom'),
];
