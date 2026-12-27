import { checkName, type FlagDoc } from '@vexillographer/flag-core';
import { flushDocToLocation, readDocFromLocation, writeDocToLocation } from './features/share';
import { openingFlag, useEditor } from './store';

/** The flag as it came from a link. The link already says it, so it is not written back. */
let fromLink: FlagDoc | null = null;

export const UNFIT_NAME = 'That name cannot be used on a flag, so it was left out. Try a different one.';

/** Counts attempts to open a flag. Reading a link takes a moment, and only the latest attempt counts. */
let attempt = 0;

/** Load the flag in the address bar, if there is one. */
export async function openFromLocation(): Promise<void> {
  const mine = ++attempt;
  let found;
  try {
    found = await readDocFromLocation();
  } catch {
    if (mine === attempt) useEditor.setState({ arrival: { kind: 'unread' }, dialog: null });
    return;
  }
  if (!found || mine !== attempt) return;
  const { load } = useEditor.getState();
  if (!found.ok) {
    useEditor.setState({ arrival: { kind: 'broken', reason: found.reason }, dialog: null });
    return;
  }
  const fit = checkName(found.doc.name).ok;
  const doc = fit ? found.doc : { ...found.doc, name: '' };
  fromLink = fit ? doc : null;
  useEditor.setState({ dialog: null });
  load(doc, found.shared ? { kind: 'shared' } : null, fit ? null : { fact: UNFIT_NAME });
}

/** Leave a shared flag or a broken link behind. */
export function startNewFlag(): void {
  attempt++;
  fromLink = null;
  const doc = openingFlag();
  useEditor.getState().load(doc);
  writeDocToLocation(doc);
  flushDocToLocation();
}

/**
 * Read the address bar now and whenever a link is pasted into it, and keep it in step with the flag.
 * `ready` resolves once a link that was there at the start has been opened.
 */
export function startSession(): { ready: Promise<void>; stop: () => void } {
  const unsubscribe = useEditor.subscribe((s, before) => {
    if (s.doc !== before.doc && s.doc !== fromLink) writeDocToLocation(s.doc);
  });
  const onHashChange = () => void openFromLocation();
  window.addEventListener('hashchange', onHashChange);
  return {
    ready: openFromLocation(),
    stop: () => {
      unsubscribe();
      window.removeEventListener('hashchange', onHashChange);
    },
  };
}
