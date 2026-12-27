import type { ReferenceFlag } from './types';

/** What a comparison flag stands for. National and territorial flags are the original set. */
export type ReferenceKind = 'regional' | 'city';

/** A regional (state, province, canton, prefecture, county...) or city flag, with the country it belongs to. */
export interface SubnationalFlag {
  flag: ReferenceFlag;
  kind: ReferenceKind;
  /** The country's common English name as it reads in a sentence: "the United States", "Japan". */
  country: string;
}

export const regional = (country: string, flag: ReferenceFlag): SubnationalFlag => ({ flag, kind: 'regional', country });
export const city = (country: string, flag: ReferenceFlag): SubnationalFlag => ({ flag, kind: 'city', country });
