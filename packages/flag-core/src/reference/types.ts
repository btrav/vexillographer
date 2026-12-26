import type { FlagDoc } from '../schema';

/** One national or territorial flag in the comparison set. */
export interface ReferenceFlag {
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

/** Where one reference flag comes from. Kept by hand, apart from the flags; a test compares the two. */
export interface ReferenceProvenance {
  id: string;
  author: string;
  source: string;
  license: string;
  needsReview: boolean;
  reviewDate: string | null;
}
