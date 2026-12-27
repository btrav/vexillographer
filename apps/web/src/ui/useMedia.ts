import { useSyncExternalStore } from 'react';

/** Below this width the columns stack, flag first. Matches the breakpoints in the CSS modules. */
export const PHONE = '(max-width: 860px)';

/** Between a phone and three columns: parts and colors sit beneath the verdict. */
export const TWO_COLUMNS = '(min-width: 861px) and (max-width: 1199px)';

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
