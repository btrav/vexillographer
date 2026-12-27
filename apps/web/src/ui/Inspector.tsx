import { setFimbriation } from '@vexillographer/flag-core';
import { useState } from 'react';
import { colorName, withArticle } from '../lib/colors';
import { dimensionsOf } from '../lib/dimensions';
import { defaultEdging, findCharge, findOverlay, ownerId } from '../lib/editing';
import { useEditor } from '../store';
import { later } from './later';
import styles from './Inspector.module.css';
import ui from './ui.module.css';

const Sizes = later(() => import('./Sizes').then((m) => m.Sizes), { waiting: 'Loading.' });
export const preloadSizes = Sizes.preload;

/** Outline, sizes and arrangement of the selected part. */
export function Inspector() {
  const { doc, selectedLayerId: layerId, locked, setDoc, select } = useEditor();
  const [open, setOpen] = useState(false);
  const isLocked = locked.includes(ownerId(layerId));
  const overlay = findOverlay(doc, layerId);
  const charge = findCharge(doc, layerId);
  const dimensions = dimensionsOf(doc, layerId);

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
          {open && <Sizes />}
        </details>
      )}
    </>
  );
}
