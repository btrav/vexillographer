import { encodeShare, looksLikeShare, type FlagDoc } from '@vexillographer/flag-core';

const DELAY_MS = 300;
/** Kept in the history entry, to tell a visitor's own work (after a reload) from a link they were sent. */
const OWN = 'flagMakerOwn';

export type LocationDoc =
  /** `shared`: they followed someone's link, as opposed to reloading their own flag. */
  | { ok: true; doc: FlagDoc; shared: boolean }
  | { ok: false; reason: string };

/** The flag in the address bar. Null when there is no share link there at all. Fails when the code to read it cannot be loaded. */
export async function readDocFromLocation(): Promise<LocationDoc | null> {
  const { hash } = window.location;
  if (!looksLikeShare(hash)) return null;
  const state: unknown = window.history.state;
  const own = typeof state === 'object' && state !== null && OWN in state;
  const { decodeShare } = await import('./decodeLink');
  const result = decodeShare(hash);
  if (!result.ok) return result;
  return { ok: true, doc: result.doc, shared: !own };
}

let timer: ReturnType<typeof setTimeout> | undefined;
let pending: FlagDoc | undefined;

/** Write any waiting change now. */
export function flushDocToLocation(): void {
  clearTimeout(timer);
  timer = undefined;
  if (!pending) return;
  const doc = pending;
  pending = undefined;
  const state: unknown = window.history.state;
  try {
    window.history.replaceState({ ...(typeof state === 'object' ? state : null), [OWN]: true }, '', `#${encodeShare(doc)}`);
  } catch {
    // Some browsers limit how often this may be called. The next change writes the newer flag anyway.
  }
}

/** Keep the address bar in step with the flag, without adding history entries. Safe to call on every edit. */
export function writeDocToLocation(doc: FlagDoc): void {
  pending = doc;
  clearTimeout(timer);
  timer = setTimeout(flushDocToLocation, DELAY_MS);
}

if (typeof window !== 'undefined') window.addEventListener('pagehide', flushDocToLocation);

/** The full link to a flag. */
export const shareUrl = (doc: FlagDoc): string => `${window.location.href.split('#')[0]}#${encodeShare(doc)}`;
