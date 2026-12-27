import { flagBox, SEAM_STROKE, shapes, type FlagDoc } from '@vexillographer/flag-core';
import { memo } from 'react';

/** A real flag at its true proportions. Give the height in CSS; the width follows. */
export const FlagImage = memo(function FlagImage({ doc, name, className }: { doc: FlagDoc; name: string; className?: string }) {
  const { w, h } = flagBox(doc);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Flag of ${name}`} className={className} style={{ aspectRatio: `${w} / ${h}` }}>
      {shapes(doc).map((s) => (
        <path key={s.layerId} d={s.d} fill={s.fill} {...(s.role === 'field' ? { stroke: s.fill, strokeWidth: SEAM_STROKE } : {})} />
      ))}
    </svg>
  );
});
