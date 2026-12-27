import { flagBox, SEAM_STROKE, shapes } from '@vexillographer/flag-core';
import { useRef, type PointerEvent } from 'react';
import { useWords } from '../features/heraldry';
import { patchCharge } from '../lib/dimensions';
import { findCharge, ownerId } from '../lib/editing';
import { useEditor } from '../store';
import { VISIONS, type Vision } from './colorVision';
import styles from './Stage.module.css';

const MARGIN = 6;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Settle on the middle when close to it. */
const snap = (n: number) => (Math.abs(n - 0.5) < 0.012 ? 0.5 : Math.round(n * 1000) / 1000);
let drags = 0;

/**
 * The editable flag. Clicking a part selects it and dragging a symbol moves it. Both have keyboard
 * equivalents elsewhere (the parts list, the Across and Down fields), so the drawing itself is an image.
 */
export function FlagCanvas({ vision }: { vision: Vision }) {
  const { doc, selectedLayerId, locked, select, setDoc } = useEditor();
  const box = flagBox(doc);
  const words = useWords(doc);
  const matrix = VISIONS.find((v) => v.id === vision)?.matrix;
  const filter = matrix ? 'url(#color-vision)' : undefined;
  const drawn = shapes(doc);
  const chosen = drawn.find((s) => s.layerId === selectedLayerId);
  const outline = chosen?.d;
  const drag = useRef<{ key: string; px: number; py: number; x: number; y: number; moved: boolean } | null>(null);

  const down = (e: PointerEvent<SVGPathElement>, layerId: string) => {
    if (e.button !== 0) return;
    select(layerId);
    const charge = findCharge(doc, layerId);
    if (!charge) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { key: `drag:${++drags}`, px: e.clientX, py: e.clientY, x: charge.x, y: charge.y, moved: false };
  };
  const move = (e: PointerEvent<SVGPathElement>, layerId: string) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    const scale = e.currentTarget.getScreenCTM()!.a;
    const x = snap(clamp(d.x + dx / scale / box.w));
    const y = snap(clamp(d.y + dy / scale / box.h));
    const latest = useEditor.getState().doc;
    setDoc(patchCharge(latest, ownerId(layerId), { x, y }), { coalesceKey: d.key });
  };
  const end = () => {
    drag.current = null;
  };

  return (
    <svg
      viewBox={`${-MARGIN} ${-MARGIN} ${box.w + 2 * MARGIN} ${box.h + 2 * MARGIN}`}
      role="img"
      aria-label={[doc.name || 'Your flag', words].filter(Boolean).join(': ')}
      className={styles.flag}
    >
      {matrix && (
        <filter id="color-vision" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={matrix} />
        </filter>
      )}
      {/* The inner svg trims symbols that stick out of the flag. */}
      <svg x="0" y="0" width={box.w} height={box.h}>
        <g filter={filter}>
        {drawn.map((s) => {
          const isLocked = locked.includes(ownerId(s.layerId));
          return (
            <path
              key={s.layerId}
              d={s.d}
              fill={s.fill}
              {...(s.role === 'field' ? { stroke: s.fill, strokeWidth: SEAM_STROKE } : {})}
              data-layer={s.layerId}
              className={styles.part}
              style={{ pointerEvents: isLocked ? 'none' : undefined, touchAction: s.role === 'charge' && s.layerId === selectedLayerId ? 'none' : undefined }}
              onPointerDown={(e) => down(e, s.layerId)}
              onPointerMove={(e) => move(e, s.layerId)}
              onPointerUp={end}
              onPointerCancel={end}
            />
          );
        })}
        </g>
      </svg>
      <g fill="none" pointerEvents="none" strokeLinejoin="round">
        <rect x="0" y="0" width={box.w} height={box.h} stroke="var(--flag-edge)" vectorEffect="non-scaling-stroke" />
        {/* The same two colors in light and dark, because they sit on the flag and not on the page. */}
        <path d={outline} stroke="#FFFFFF" strokeWidth={chosen?.role === 'charge' ? 10 : 7} vectorEffect="non-scaling-stroke" />
        <path d={outline} stroke="#A3006B" strokeWidth={chosen?.role === 'charge' ? 6 : 3} vectorEffect="non-scaling-stroke" data-selection="" />
      </g>
      {/* Symbols can be finer than the outline. Drawing them again leaves only its outer half showing. */}
      {chosen?.role === 'charge' && (
        <svg x="0" y="0" width={box.w} height={box.h} pointerEvents="none">
          <path d={chosen.d} fill={chosen.fill} filter={filter} />
        </svg>
      )}
    </svg>
  );
}
