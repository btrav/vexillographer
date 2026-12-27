import type { FlagDoc } from '../schema';

/** What a comparison flag stands for. A region is a state, province, canton, prefecture, county or the like. */
export type ReferenceKind = 'national' | 'territory' | 'regional' | 'city';

/** A flag as the data files write it, before it is known what it stands for. */
export interface EncodedFlag {
  id: string;
  /** Common name as it reads inside a sentence, with its article: "the Netherlands". */
  name: string;
  doc: FlagDoc;
  /** Height to width. The same values as `doc.ratio`. */
  ratio: { h: number; w: number };
  /** True when the real flag has an emblem, script or detail that is left out or only roughly shown here. */
  simplified: boolean;
  /** What is left out, as a full sentence. Empty when `simplified` is false. */
  simplificationNote: string;
  /** Set when a country flies more than one version and this is one of them. */
  versionNote?: string;
  colorsApproximate: true;
  needsReview: true;
  source: string;
  reviewDate: string | null;
  /** The flag bears religious script. It must never be cut up and recombined. */
  excludeFromMashup: boolean;
}

/** One flag in the comparison set. */
export interface ReferenceFlag extends EncodedFlag {
  kind: ReferenceKind;
  /** The country a region or city belongs to, as it reads in a sentence. Absent for nations and territories. */
  country?: string;
  /**
   * False when nothing but a plain field is left once the emblem is left out. Such a flag stays on record, but
   * it is never offered as a match: otherwise every plain blue design would "resemble" Nebraska.
   */
  matchable: boolean;
  /** A plain shape stands in for the emblem, so a likeness to it says little. See `standIns.ts`. */
  standIn: boolean;
}

/** Where one reference flag comes from. Kept by hand, apart from the flags; a test compares the two. */
export interface ReferenceProvenance {
  id: string;
  author: string;
  source: string;
  license: string;
  needsReview: boolean;
  reviewDate: string | null;
}
