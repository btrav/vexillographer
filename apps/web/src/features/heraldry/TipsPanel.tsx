import { tips, type FlagDoc } from '@vexillographer/flag-core';
import { useMemo } from 'react';
import styles from './heraldry.module.css';

export interface TipsPanelProps {
  doc: FlagDoc;
  /** Dry voice: adds a joke under the fact. */
  dry: boolean;
  onApply(doc: FlagDoc): void;
}

export function TipsPanel({ doc, dry, onApply }: TipsPanelProps) {
  const found = useMemo(() => tips(doc), [doc]);
  return (
    <div className={styles.stack}>
      <ul className={styles.tips}>
        {found.map((tip) => {
          const { fix } = tip;
          return (
            <li key={tip.id} className={styles.tip}>
              <p className={styles.fact}>
                {tip.observation} {tip.reason}
              </p>
              {dry && tip.dryLine && <p className={styles.dry}>{tip.dryLine}</p>}
              {tip.exception && <p className={styles.detail}>{tip.exception}</p>}
              {fix && (
                <button type="button" className={styles.fix} onClick={() => onApply(fix.apply(doc))}>
                  {fix.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className={styles.small}>Tips are suggestions, not rules. Plenty of well-loved flags ignore them.</p>
    </div>
  );
}
