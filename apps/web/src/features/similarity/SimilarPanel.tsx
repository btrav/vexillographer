import {
  nameInFull, nameSeveral, REFERENCE_COUNTS, UNMATCHABLE_COUNTS, type FlagDoc, type ReferenceKind, type Relative, type RelativeGroup,
} from '@vexillographer/flag-core';
import { useId } from 'react';
import { FlagImage } from './FlagImage';
import styles from './similarity.module.css';
import { FILTERS, kindsCompared, setFilter, useComparison, type Filter } from './state';
import { NO_ANSWER, useRelatives } from './useRelatives';

const SHOWN = 6;
const capitalized = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const KIND_LABEL: Partial<Record<ReferenceKind, string>> = { regional: 'Regional', city: 'City' };

export interface SimilarPanelProps {
  doc: FlagDoc;
  dry: boolean;
}

/** The closest real flags, each with its band and the reasons for it. Look-alikes share one entry. */
export function SimilarPanel({ doc, dry }: SimilarPanelProps) {
  const id = useId();
  const comparison = useComparison();
  const found = useRelatives(doc, SHOWN);
  const groups = typeof found === 'string' ? null : found.groups;
  return (
    <div className={styles.panel}>
      <div className={styles.filter}>
        <label htmlFor={id}>Compare with</label>
        <select id={id} className={styles.select} value={comparison.filter} onChange={(e) => setFilter(e.target.value as Filter)}>
          {FILTERS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {typeof found === 'string' && <p>{NO_ANSWER[found]}</p>}
      {groups?.length === 0 && (
        <p>
          No flag in our set is built like this one.
          {dry && <span className={styles.aside}>You are on your own for now.</span>}
        </p>
      )}
      {groups && groups.length > 0 && (
        <ul className={styles.list}>
          {groups.map((group) => (
            <GroupItem key={group.members[0]!.id} group={group} />
          ))}
        </ul>
      )}
      <p className={styles.footer}>
        {comparison.filter === 'all' && comparison.regional !== 'ready' && comparison.national === 'ready' && (
          <>{comparison.regional === 'failed' ? 'The regional and city flags could not be loaded.' : 'Regional and city flags are still on their way.'} </>
        )}
        {groups && <>{countsText(kindsCompared(comparison))} </>}
        All were encoded from memory, some with the help of search summaries, and none has been reviewed yet. A match means the
        flags look alike, not that they share a history.
      </p>
    </div>
  );
}

function GroupItem({ group: { band, members, reasons } }: { group: RelativeGroup }) {
  const first = members[0]!;
  // A label only when it is true of every flag here.
  const kind = members.every((m) => m.kind === first.kind) ? KIND_LABEL[first.kind] : undefined;
  // Nothing to open when every flag is named above and there is no more to say about any of them.
  const more = nameSeveral(members) !== nameSeveral(members, members.length) || members.some((m) => m.versionNote || ownReasons(m, reasons).length);
  return (
    <li className={styles.item}>
      <FlagImage doc={first.doc} name={first.name} className={styles.itemFlag} />
      <div className={styles.itemText}>
        <p className={styles.itemHead}>
          <span className={styles.name}>{capitalized(nameSeveral(members))}</span>{' '}
          <span className={band === 'Twin' ? styles.twin : styles.band}>{band}</span>{' '}
          {kind && <span className={styles.kind}>{kind}</span>}
        </p>
        <p className={styles.reasons}>{reasons.join(' ')}</p>
        {members.length === 1 && first.versionNote && <p className={styles.version}>{first.versionNote}</p>}
        {members.length > 1 && more && (
          <details className={styles.members}>
            <summary>{members.length === 2 ? 'About both flags' : `About all ${members.length} flags`}</summary>
            <ul>
              {members.map((m) => (
                <Member key={m.id} flag={m} known={reasons} />
              ))}
            </ul>
          </details>
        )}
      </div>
    </li>
  );
}

const ownReasons = (flag: Relative, known: readonly string[]) => flag.reasons.filter((reason) => !known.includes(reason));

/** One flag of a group: its name, and what is not already said about the whole group. */
function Member({ flag, known }: { flag: Relative; known: readonly string[] }) {
  const kind = KIND_LABEL[flag.kind];
  const own = ownReasons(flag, known);
  return (
    <li>
      {capitalized(nameInFull(flag))}
      {kind && <> <span className={styles.kind}>{kind}</span></>}
      {own.length > 0 && <span className={styles.memberNote}>{own.join(' ')}</span>}
      {flag.versionNote && <span className={`${styles.memberNote} ${styles.version}`}>{flag.versionNote}</span>}
    </li>
  );
}

/** "Compared with 236 national and territorial, 433 regional and 151 city flags. Another 27 are left out: ..." */
export function countsText(kinds: readonly ReferenceKind[]): string {
  const sum = (counts: Readonly<Record<ReferenceKind, number>>, of: readonly ReferenceKind[]) =>
    of.reduce((total, kind) => total + (kinds.includes(kind) ? counts[kind] : 0), 0);
  const parts = ([[['national', 'territory'], 'national and territorial'], [['regional'], 'regional'], [['city'], 'city']] as Array<[ReferenceKind[], string]>)
    .map(([of, name]) => [sum(REFERENCE_COUNTS, of) - sum(UNMATCHABLE_COUNTS, of), name] as const)
    .filter(([count]) => count > 0)
    .map(([count, name]) => `${count} ${name}`);
  const last = parts.pop();
  const left = sum(UNMATCHABLE_COUNTS, kinds);
  const [are, them] = left === 1 ? ['is', 'its emblem it is'] : ['are', 'their emblems they are'];
  return `Compared with ${parts.length ? `${parts.join(', ')} and ` : ''}${last} flags.${left ? ` ${left} more ${are} left out, because without ${them} only a plain field.` : ''}`;
}
