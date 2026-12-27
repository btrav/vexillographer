import { EVIDENCE_INFO, type Evidence } from '@vexillographer/flag-core';
import type { ReactNode } from 'react';
import styles from './heraldry.module.css';

/** One outline per label, so that the kinds differ in shape and not in color. */
const ICONS: Record<Evidence, ReactNode> = {
  // A page with a folded corner and a line of text.
  documented: <path d="M2 1h5l3 3v7H2zM4 7h4" />,
  traditional: <circle cx="6" cy="6" r="4.5" />,
  modern: <path d="M6 1.5 11 10.5H1z" />,
  yours: <path d="M6 1 11 6 6 11 1 6z" />,
};

/** How well a statement is supported: an icon and a word. */
export function EvidenceLabel({ evidence }: { evidence: Evidence }) {
  const { label, explanation } = EVIDENCE_INFO[evidence];
  return (
    <span className={styles.evidence} title={explanation}>
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        {ICONS[evidence]}
      </svg>
      {label}
    </span>
  );
}
