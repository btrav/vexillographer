import { render, type FlagDoc } from '@vexillographer/flag-core';
import { useMemo } from 'react';

interface Props {
  doc: FlagDoc;
  className?: string;
  /** Accessible name. Leave out for a picture that the text beside it already describes. */
  title?: string;
}

/** The flag as inline SVG. Size it with `className`; the ratio takes care of itself. */
export function FlagPicture({ doc, className, title }: Props) {
  // The title is the only free text in the markup, and `render` escapes it.
  const svg = useMemo(() => render({ ...doc, name: '' }, { title: title ?? '' }), [doc, title]);
  return <div className={className} style={{ aspectRatio: `${doc.ratio.w} / ${doc.ratio.h}` }} dangerouslySetInnerHTML={{ __html: svg }} />;
}
