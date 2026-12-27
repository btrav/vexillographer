import type { FlagDoc } from '@vexillographer/flag-core';
import { FlagImage } from './FlagImage';
import styles from './similarity.module.css';
import { NO_ANSWER, useRelatives } from './useRelatives';

export interface VerdictStripProps {
  doc: FlagDoc;
  /** The dry voice adds a remark under the fact. */
  dry: boolean;
  /** Called by the "See why" button. Without it there is no button. */
  onSeeWhy?: () => void;
}

/** One line under the flag: which real flags it is closest to. */
export function VerdictStrip({ doc, dry, onSeeWhy }: VerdictStripProps) {
  const found = useRelatives(doc, 1);
  const answer = typeof found === 'string' ? null : found.verdict;
  return (
    <div className={styles.strip}>
      <div className={styles.answer}>
        {answer && answer.flags.length > 0 && (
          <div className={styles.flags}>
            {answer.flags.map((r) => (
              <FlagImage key={r.id} doc={r.doc} name={r.name} className={styles.verdictFlag} />
            ))}
          </div>
        )}
        <div className={styles.words}>
          {/* Only the fact is announced, and only when its words change. */}
          <p className={styles.fact} aria-live="polite" aria-atomic="true">{typeof found === 'string' ? NO_ANSWER[found] : found.verdict.fact}</p>
          {dry && answer && <p className={styles.dry}>{answer.dryLine}</p>}
          {dry && found === 'waiting' && <p className={styles.dry}>The label is being printed.</p>}
        </div>
      </div>
      {onSeeWhy && (
        <button type="button" className={styles.button} onClick={onSeeWhy}>
          See why
        </button>
      )}
    </div>
  );
}
