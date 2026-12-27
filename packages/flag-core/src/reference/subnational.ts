import type { EncodedFlag, ReferenceKind } from './types';

/** A regional (state, province, canton, prefecture, county...) or city flag, with the country it belongs to. */
export interface SubnationalFlag {
  flag: EncodedFlag;
  kind: Extract<ReferenceKind, 'regional' | 'city'>;
  /** The country's common English name as it reads in a sentence: "the United States", "Japan". */
  country: string;
}

export const regional = (country: string, flag: EncodedFlag): SubnationalFlag => ({ flag, kind: 'regional', country });
export const city = (country: string, flag: EncodedFlag): SubnationalFlag => ({ flag, kind: 'city', country });
