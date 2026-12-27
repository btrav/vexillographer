import { flagBox, SEAM_STROKE, shapes, type FlagDoc } from '@vexillographer/flag-core';
import { memo } from 'react';

/** The flag's shapes. Neighboring field colors get a hairline of their own fill to close the seams. */
export const FlagShapes = ({ doc }: { doc: FlagDoc }) =>
  shapes(doc).map((s) => (
    <path key={s.layerId} d={s.d} fill={s.fill} {...(s.role === 'field' ? { stroke: s.fill, strokeWidth: SEAM_STROKE } : {})} />
  ));

/** A small decorative flag. Name it in text next to it. */
export const FlagThumb = memo(function FlagThumb({ doc, className }: { doc: FlagDoc; className?: string }) {
  const box = flagBox(doc);
  return (
    <svg viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true" className={className}>
      <FlagShapes doc={doc} />
    </svg>
  );
});
