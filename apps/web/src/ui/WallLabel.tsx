import { checkName, LIMITS } from '@vexillographer/flag-core';
import { useState } from 'react';
import { wallLabel } from '../lib/wallLabel';
import { useDry, useEditor } from '../store';
import { RatioField } from './RatioField';
import styles from './WallLabel.module.css';

/** The museum label beside the flag. Its title is the field for the flag's name. */
export function WallLabel({ withRatio }: { withRatio: boolean }) {
  const { doc } = useEditor();
  const dry = useDry();
  const { layout, medium } = wallLabel(doc);
  return (
    <section aria-label="Label" className={styles.label}>
      <NameField />
      {/* The keys make each line fade in when its words change. */}
      <div className={styles.facts}>
        <p key={layout} className={styles.line}>{layout}{!withRatio && `, ${doc.ratio.h}:${doc.ratio.w}`}</p>
        <p key={medium} className={styles.line}>{medium}</p>
      </div>
      {withRatio && <RatioField />}
      {dry && <p className={styles.lent}>Lent by the person at the keyboard.</p>}
    </section>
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
  // A text area, so that a long name wraps on the label. It is still a single line of text.
  return (
    <textarea
      className={styles.name}
      aria-label="Flag name"
      title="Name this flag"
      rows={1}
      value={refused ?? doc.name}
      maxLength={LIMITS.nameLength}
      autoComplete="off"
      spellCheck={false}
      enterKeyHint="done"
      placeholder="Untitled flag"
      aria-invalid={refused !== null || undefined}
      aria-describedby={refused !== null ? 'status' : undefined}
      onChange={(e) => change(e.target.value.replace(/[\r\n]+/g, ' '))}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
    />
  );
}
