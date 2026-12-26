import {
  getCharge, listParts, migrate, setFimbriation, type Arrangement, type FlagDoc,
} from '@flag-maker/flag-core';
import { useState } from 'react';
import { colorName, withArticle } from '../lib/colors';
import { dimensionsOf, patchCharge, setArrangement, setSerrated } from '../lib/dimensions';
import { defaultEdging, findCharge, findOverlay, ownerId, splitCharge } from '../lib/editing';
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

/** Outline, sizes and arrangement of the selected part. */
export function Inspector() {
  const { doc, selectedLayerId: layerId, locked, setDoc, select } = useEditor();
  const [open, setOpen] = useState(false);
  const isLocked = locked.includes(ownerId(layerId));
  const overlay = findOverlay(doc, layerId);
  const charge = findCharge(doc, layerId);
  const dimensions = dimensionsOf(doc, layerId);
  const owner = listParts(doc).find((p) => p.layerId === ownerId(layerId));

  /** The schema has the last word on every number. */
  const apply = (next: FlagDoc, key: string): string | null => {
    const result = migrate(next);
    if (!result.ok) return 'That does not fit together with the other sizes.';
    setDoc(next, { coalesceKey: `${layerId}:${key}` });
    return null;
  };

  const edging = overlay ? (overlay.fimbriation ? doc.palette[overlay.fimbriation.color]! : defaultEdging(doc, overlay.id)) : '';
  const edgingId = overlay ? `${overlay.id}.fimbriation` : '';

  return (
    <>
      {overlay && (
        <div className={ui.row}>
          <label className={ui.check}>
            <input
              type="checkbox"
              checked={Boolean(overlay.fimbriation)}
              disabled={isLocked}
              onChange={(e) => setDoc(setFimbriation(doc, overlay.id, e.target.checked ? { hex: edging } : null))}
            />
            Fimbriation ({withArticle(colorName(edging))} outline)
          </label>
          {overlay.fimbriation && layerId !== edgingId && (
            <button type="button" className={ui.button} onClick={() => select(edgingId)}>
              Choose the outline color
            </button>
          )}
        </div>
      )}
      {isLocked && <p className={ui.note}>This part is locked. Unlock it in the list of parts to change it.</p>}
      {dimensions.length > 0 && (
        <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary className={styles.summary}>
            {charge ? 'Size, place and number' : 'Size and place'}
          </summary>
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
              {dimensions.map(({ key, set, ...field }) => (
                <NumberField key={`${layerId}:${key}`} {...field} disabled={isLocked} onCommit={(v) => apply(set(v), key)} />
              ))}
            </div>
          </div>
        </details>
      )}
    </>
  );
}
