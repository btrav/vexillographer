import { getCharge, listParts, migrate, type Arrangement, type FlagDoc } from '@vexillographer/flag-core';
import { dimensionsOf, patchCharge, setArrangement, setOffset, setSerrated, setWavy } from '../lib/dimensions';
import { findCharge, findOverlay, ownerId, splitCharge } from '../lib/editing';
import { useEditor } from '../store';
import { NumberField } from './NumberField';
import styles from './Inspector.module.css';
import ui from './ui.module.css';

const ARRANGEMENTS: ReadonlyArray<[Arrangement['type'], string]> = [
  ['single', 'One'],
  ['row', 'In a row'],
  ['ring', 'In a ring'],
  ['arc', 'In an arc'],
];

/** Every number of the selected part. It checks edits with the validator, which is large, so it is loaded when first opened. */
export function Sizes() {
  const { doc, selectedLayerId: layerId, locked, setDoc } = useEditor();
  const isLocked = locked.includes(ownerId(layerId));
  const overlay = findOverlay(doc, layerId);
  const charge = findCharge(doc, layerId);
  const owner = listParts(doc).find((p) => p.layerId === ownerId(layerId));

  /** The schema has the last word on every number. */
  const apply = (next: FlagDoc, key: string): string | null => {
    const result = migrate(next);
    if (!result.ok) return 'That does not fit together with the other sizes.';
    setDoc(next, { coalesceKey: `${layerId}:${key}` });
    return null;
  };

  return (
    <div className={styles.body}>
      <p className={ui.note}>{owner?.term}. Fractions such as 1/3 work too.</p>
      {overlay?.type === 'hoist-band' && (
        <label className={ui.check}>
          <input
            type="checkbox"
            checked={Boolean(overlay.serration)}
            disabled={isLocked}
            onChange={(e) => setDoc(setSerrated(doc, overlay.id, e.target.checked))}
          />
          Serrated (a zigzag edge)
        </label>
      )}
      {overlay?.type === 'saltire' && (
        <label className={ui.check}>
          <input
            type="checkbox"
            checked={Boolean(overlay.offset)}
            disabled={isLocked}
            onChange={(e) => setDoc(setOffset(doc, overlay.id, e.target.checked))}
          />
          Offset arms, like the red ones of the Union Jack
        </label>
      )}
      {layerId.startsWith('field.') && doc.field.type === 'stripes' && (
        <label className={ui.check}>
          <input type="checkbox" checked={Boolean(doc.field.wave)} disabled={isLocked} onChange={(e) => setDoc(setWavy(doc, e.target.checked))} />
          Wavy edges on every stripe
        </label>
      )}
      {charge && getCharge(charge.charge)!.slots.length > 1 && (
        <label className={ui.check}>
          <input
            type="checkbox"
            checked={charge.colors.length > 1}
            disabled={isLocked}
            onChange={(e) => setDoc(splitCharge(doc, charge.id, e.target.checked))}
          />
          Two colors
        </label>
      )}
      <div className={styles.fields}>
        {charge && (
          <label className={styles.field}>
            Arrangement
            <select
              className={`${ui.select} ${styles.select}`}
              value={charge.arrangement.type}
              disabled={isLocked}
              onChange={(e) => apply(setArrangement(doc, charge.id, e.target.value as Arrangement['type']), 'arrangement')}
            >
              {ARRANGEMENTS.map(([value, name]) => (
                <option key={value} value={value}>{name}</option>
              ))}
            </select>
          </label>
        )}
        {charge && 'orient' in charge.arrangement && (
          <label className={styles.field}>
            Each copy
            <select
              className={`${ui.select} ${styles.select}`}
              value={charge.arrangement.orient}
              disabled={isLocked}
              onChange={(e) =>
                apply(patchCharge(doc, charge.id, { arrangement: { ...charge.arrangement, orient: e.target.value } as Arrangement }), 'orient')
              }
            >
              <option value="upright">Upright</option>
              <option value="outward">Points outward</option>
            </select>
          </label>
        )}
        {dimensionsOf(doc, layerId).map(({ key, set, ...field }) => (
          <NumberField key={`${layerId}:${key}`} {...field} disabled={isLocked} onCommit={(v) => apply(set(v), key)} />
        ))}
      </div>
    </div>
  );
}
