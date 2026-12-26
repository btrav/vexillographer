import { getReferenceFlag, REFERENCE_FLAGS, type FlagDoc } from '@flag-maker/flag-core';
import { FlagImage } from './FlagImage';
import styles from './similarity.module.css';
import { useRelatives } from './useRelatives';

const SHOWN = 6;
const capitalized = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface SimilarPanelProps {
  doc: FlagDoc;
  dry: boolean;
}

/** The closest real flags, each with its band and the reasons for it. */
export function SimilarPanel({ doc, dry }: SimilarPanelProps) {
  const list = useRelatives(doc, SHOWN)?.list;
  return (
    <div className={styles.panel}>
      {!list && <p>Comparing with real flags.</p>}
      {list?.length === 0 && (
        <p>
          No flag in our set is built like this one.
          {dry && <span className={styles.aside}>You are on your own for now.</span>}
        </p>
      )}
      {list && list.length > 0 && (
        <ul className={styles.list}>
          {list.map((r) => {
            const version = getReferenceFlag(r.id)?.versionNote;
            return (
              <li key={r.id} className={styles.item}>
                <FlagImage doc={r.doc} name={r.name} className={styles.itemFlag} />
                <div className={styles.itemText}>
                  <p className={styles.itemHead}>
                    <span className={styles.name}>{capitalized(r.name)}</span>{' '}
                    <span className={r.band === 'Twin' ? styles.twin : styles.band}>{r.band}</span>
                  </p>
                  <p className={styles.reasons}>{r.reasons.join(' ')}</p>
                  {version && <p className={styles.version}>{version}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className={styles.footer}>
        Compared with {REFERENCE_FLAGS.length} national and territorial flags, encoded from memory and not yet reviewed. A match means the
        flags look alike, not that they share a history.
      </p>
    </div>
  );
}
