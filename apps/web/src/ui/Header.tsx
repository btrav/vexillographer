import { checkName, LIMITS } from '@vexillographer/flag-core';
import { useState } from 'react';
import { ExportMenu } from '../features/share';
import { openingFlag, useDry, useEditor } from '../store';
import styles from './Header.module.css';
import ui from './ui.module.css';

export const PITCH = 'Make a flag. See which real flags it resembles.';

export function Header() {
  const { doc, dry, setDialog, setDry, surprise } = useEditor();
  return (
    <header className={styles.header}>
      <h1 className={styles.pitch}>{PITCH}</h1>
      <NameField />
      <div className={styles.actions}>
        <button type="button" className={`${ui.button} ${ui.accent}`} onClick={surprise}>Surprise me</button>
        <button type="button" className={ui.button} aria-haspopup="dialog" onClick={() => setDialog('mashup')}>Mashup</button>
        <button
          type="button"
          className={ui.button}
          title={dry ? 'Facts with a dry remark. Switch to facts only.' : 'Facts only. Switch to facts with a dry remark.'}
          onClick={() => setDry(!dry)}
        >
          Voice: {dry ? 'Dry' : 'Plain'}
        </button>
        <button type="button" className={ui.button} aria-haspopup="dialog" onClick={() => setDialog('share')}>Share</button>
        <ExportMenu doc={doc} />
      </div>
    </header>
  );
}

const UNFIT = 'That name cannot be used on a flag. Try a different one.';

/** The only free text. A name that is not fit to show stays in this field and never reaches the flag. */
function NameField() {
  const { doc, setDoc, setStatus } = useEditor();
  const [refused, setRefused] = useState<string | null>(null);
  const [shown, setShown] = useState(doc.name);
  if (shown !== doc.name) {
    setShown(doc.name);
    // The name was changed from elsewhere (undo, a link), so what was typed here is out of date.
    if (doc.name) setRefused(null);
  }
  const change = (name: string) => {
    const { ok } = checkName(name);
    setRefused(ok ? null : name);
    const next = ok ? name : '';
    if (next !== doc.name) setDoc({ ...doc, name: next }, { coalesceKey: 'name' });
    if (!ok) setStatus(UNFIT);
    else if (refused !== null) useEditor.setState({ status: null });
  };
  return (
    <label className={styles.name}>
      <span>Flag name</span>
      <input
        className={ui.input}
        value={refused ?? doc.name}
        maxLength={LIMITS.nameLength}
        autoComplete="off"
        placeholder="A street, a pet or a sandwich will do"
        aria-invalid={refused !== null || undefined}
        aria-describedby={refused !== null ? 'status' : undefined}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}

const OPENING = openingFlag();
const START = 'Click a part of the flag, choose a color, and see which real flags it resembles.';
const TAKEN = ['This flag is already taken.', 'Twice.', 'Click a stripe, change one color, and see who it resembles next.'] as const;

/** Status messages, or the start prompt. The first prompt is only true of the flag the tool opens with. */
export function StatusStrip() {
  const { doc, status } = useEditor();
  const dry = useDry();
  const design = (d: typeof doc) => JSON.stringify([d.palette, d.field, d.overlays, d.charges]);
  const taken = design(doc) === design(OPENING);
  const text = status
    ? [status.fact, dry && status.dryLine]
    : taken
      ? [TAKEN[0], dry && TAKEN[1], TAKEN[2]]
      : [START];
  return (
    <div id="status" role="status" className={styles.strip}>
      {text.filter(Boolean).join(' ')}
    </div>
  );
}
