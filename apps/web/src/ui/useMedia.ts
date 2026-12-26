import { useSyncExternalStore } from 'react';

/** Below this width the columns stack, flag first. Matches the breakpoints in the CSS modules. */
export const PHONE = '(max-width: 860px)';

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
