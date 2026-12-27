import { describe, verdict, type FlagDoc } from '@vexillographer/flag-core';
import { ShareDialog } from './ShareDialog';

/** The share dialog, with everything it says worked out from the flag. Loaded when it is first opened. */
export function ShareThisFlag({ doc, dry, onClose }: { doc: FlagDoc; dry: boolean; onClose: () => void }) {
  const { fact, dryLine } = verdict(doc);
  return <ShareDialog doc={doc} verdict={fact} description={describe(doc)} dryLine={dry ? dryLine : ''} onClose={onClose} />;
}
