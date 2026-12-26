import { LIMITS } from '@flag-maker/flag-core';
import { mashup, onExport, onShare } from '../slots';
import { openingFlag, useEditor } from '../store';
import styles from './Header.module.css';
import ui from './ui.module.css';

export function Header() {
  const { doc, dry, setDoc, setDry, setStatus, surprise } = useEditor();
  return (
    <header className={styles.header}>
      <h1 className={styles.pitch}>Make a flag. See which real flags it resembles.</h1>
      <label className={styles.name}>
        <span>Flag name</span>
        <input
          className={ui.input}
          value={doc.name}
          maxLength={LIMITS.nameLength}
          autoComplete="off"
          placeholder="A street, a pet or a sandwich will do"
          onChange={(e) => setDoc({ ...doc, name: e.target.value }, { coalesceKey: 'name' })}
        />
      </label>
      <div className={styles.actions}>
        <button type="button" className={`${ui.button} ${ui.accent}`} onClick={surprise}>Surprise me</button>
        <button
          type="button"
          className={ui.button}
          onClick={() => {
            const next = mashup(doc);
            if (next === doc) setStatus('Mashup is not ready yet.');
            else setDoc(next);
          }}
        >
          Mashup
        </button>
        <button
          type="button"
          className={ui.button}
          title={dry ? 'Facts with a dry remark. Switch to facts only.' : 'Facts only. Switch to facts with a dry remark.'}
          onClick={() => setDry(!dry)}
        >
          Voice: {dry ? 'Dry' : 'Plain'}
        </button>
        <button type="button" className={ui.button} onClick={() => onShare(doc)}>Share</button>
        <button type="button" className={`${ui.button} ${ui.solid}`} onClick={() => onExport(doc)}>Export</button>
      </div>
    </header>
  );
}

const OPENING = openingFlag();
const START = 'Click a part of the flag, choose a color, and see which real flags it resembles.';
const START_TAKEN = 'This flag is already taken. Twice. Click a stripe, change one color, and see who it resembles next.';

/** Status messages, or the start prompt. The dry prompt is only true of the flag the tool opens with. */
export function StatusStrip() {
  const { doc, dry, status } = useEditor();
  const design = (d: typeof doc) => JSON.stringify([d.palette, d.field, d.overlays, d.charges]);
  const taken = design(doc) === design(OPENING);
  return (
    <div role="status" className={styles.strip}>
      {status || (dry && taken ? START_TAKEN : START)}
    </div>
  );
}
