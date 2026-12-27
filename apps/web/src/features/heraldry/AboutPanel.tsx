import { detectLayout, getLayout, GLOSSARY, listParts, type FlagDoc } from '@vexillographer/flag-core';
import { useMemo } from 'react';
import { ABOUT_TEXT, PLAIN_FIELD_TEXT } from './aboutText';
import { EvidenceLabel } from './EvidenceLabel';
import styles from './heraldry.module.css';

const Unchecked = () => <p className={styles.small}>Sample text. It has not been fact-checked yet.</p>;

/** Background on the layout the flag uses, whatever made it. */
export function AboutPanel({ doc }: { doc: FlagDoc }) {
  const id = useMemo(() => detectLayout(doc), [doc]);

  if (!id) {
    const bare = doc.field.type === 'plain' && !doc.overlays.length && !doc.charges.length;
    return (
      <div className={styles.stack}>
        <h3 className={styles.name}>{bare ? 'Plain field' : 'A mix of layouts'}</h3>
        <p className={styles.body}>
          {bare
            ? PLAIN_FIELD_TEXT
            : `This flag combines shapes in a way that no single layout name covers. Its parts: ${listParts(doc)
                .map((p) => p.term)
                .join(', ')}.`}
        </p>
        {bare && <Unchecked />}
      </div>
    );
  }

  const layout = getLayout(id);
  return (
    <div className={styles.stack}>
      <div>
        <h3 className={styles.name}>{layout.term}</h3>
        <p className={styles.small}>In plain words: {layout.explanation}</p>
        <EvidenceLabel evidence={GLOSSARY[id].evidence} />
      </div>
      <p className={styles.body}>{ABOUT_TEXT[id]}</p>
      <p className={styles.body}>{layout.examples.length > 1 ? 'Real flags that use it' : 'A real flag that uses it'}: {layout.examples.join(' and ')}.</p>
      <Unchecked />
    </div>
  );
}
