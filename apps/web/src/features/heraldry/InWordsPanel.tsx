import { blazon, describe, GLOSSARY, type FlagDoc, type GlossaryKey } from '@vexillographer/flag-core';
import { useMemo, useState } from 'react';
import { EvidenceLabel } from './EvidenceLabel';
import styles from './heraldry.module.css';

export interface InWordsPanelProps {
  doc: FlagDoc;
  selectedLayerId: string | null;
  onSelectLayer(layerId: string): void;
}

/** A blazon of more letters than this is set smaller. */
const LONG = 90;

const punctuation = (text: string): string => /^[.,;:]*/.exec(text)![0];

/** The flag in plain words, then as a blazon whose every term can be looked up. */
export function InWordsPanel({ doc, selectedLayerId, onSelectLayer }: InWordsPanelProps) {
  const words = useMemo(() => ({ plain: describe(doc), ...blazon(doc) }), [doc]);
  const [asked, setAsked] = useState<GlossaryKey | null>(null);
  // The definition goes away when an edit removes its word.
  const open = asked && words.segments.some((s) => s.term === asked) ? asked : null;
  const entry = open && GLOSSARY[open];
  const long = words.segments.reduce((n, s) => n + s.text.length, 0) > LONG;

  return (
    <div className={styles.stack}>
      <p className={styles.plain}>{words.plain}</p>
      <h3 className={styles.label}>
        {words.approximate ? 'Roughly how a herald would say it (approximate blazon)' : 'How a herald would say it (blazon)'}
      </h3>
      <p className={long ? `${styles.blazon} ${styles.long}` : styles.blazon}>
        {words.segments.map(({ text, term, layerId }, i) => {
          const before = words.segments[i - 1];
          // Punctuation is written together with the word it follows.
          if (!term) return <span key={i}>{before?.term ? text.slice(punctuation(text).length) : text}</span>;
          const selected = layerId !== undefined && layerId === selectedLayerId;
          const next = words.segments[i + 1];
          return (
            <span key={i} className={styles.joined}>
              <button
                type="button"
                className={[styles.word, open === term && styles.open, selected && styles.selected].filter(Boolean).join(' ')}
                aria-pressed={layerId === undefined ? undefined : selected}
                aria-expanded={open === term}
                onClick={() => {
                  setAsked(open === term && (selected || layerId === undefined) ? null : term);
                  if (layerId !== undefined && !selected) onSelectLayer(layerId);
                }}
              >
                {text}
              </button>
              {next && !next.term && punctuation(next.text)}
            </span>
          );
        })}
      </p>
      <p className={styles.small}>Tap a word to see what it means and which part it names.</p>
      <div aria-live="polite">
        {entry && (
          <div className={styles.definition}>
            <dfn>{entry.term}</dfn>
            <p>{entry.definition}</p>
            <EvidenceLabel evidence={entry.evidence} />
          </div>
        )}
      </div>
      <ul className={styles.notes}>
        {words.gaps.map((gap) => (
          <li key={gap}>{gap}</li>
        ))}
        <li>Blazon names colors, not exact shades or proportions.</li>
      </ul>
    </div>
  );
}
