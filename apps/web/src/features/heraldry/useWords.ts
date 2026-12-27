import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useMemo, useState } from 'react';

type Describe = typeof import('./describeFlag').describe;
let ready: Describe | undefined;
const load = () => import('./describeFlag').then((m) => (ready = m.describe));

/** The flag in plain words, for people who do not see it. Empty until the code that finds the words is there. */
export function useWords(doc: FlagDoc): string {
  const [describe, setDescribe] = useState<Describe | undefined>(() => ready);
  useEffect(() => {
    if (!describe) load().then((loaded) => setDescribe(() => loaded), () => {});
  }, [describe]);
  return useMemo(() => describe?.(doc) ?? '', [describe, doc]);
}
