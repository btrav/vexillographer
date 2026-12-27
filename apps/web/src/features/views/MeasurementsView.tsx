import { constructionSheet, constructionSvg, type FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './MeasurementsView.module.css';
import shared from './views.module.css';

/** Smallest size, in CSS pixels, at which the dimension labels stay readable. */
const MIN_LABEL = 11;

/** A construction sheet: the flag drawn pale with its dimensions, always on white paper. */
export function MeasurementsView({ doc }: { doc: FlagDoc }) {
  const paper = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry!.contentRect.width)));
    observer.observe(paper.current!);
    return () => observer.disconnect();
  }, []);

  const sheet = useMemo(() => {
    // Larger labels need wider margins, which shrinks the drawing: a few rounds settle it.
    let fontSize = 9;
    let next = constructionSheet(doc, { fontSize });
    for (let i = 0; i < 4 && width > 0; i++) {
      const wanted = Math.min(24, Math.max(9, (MIN_LABEL * next.bounds.w) / width));
      if (wanted - fontSize < 0.25) break;
      fontSize = wanted;
      next = constructionSheet(doc, { fontSize });
    }
    return next;
  }, [doc, width]);
  const svg = useMemo(() => constructionSvg(doc, sheet), [doc, sheet]);

  return (
    <div className={shared.view}>
      <div className={shared.stage}>
        <div className={styles.paper}>
          <div ref={paper} className={styles.drawing} dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
      </div>
      <div className={shared.footer}>
        <ul className={styles.colors} aria-label="Colors">
          {sheet.colors.map((c) => (
            <li key={`${c.term} ${c.hex}`}>
              <span className={styles.chip} style={{ background: c.hex }} aria-hidden="true" />
              {c.term} <span className={shared.mono}>{c.hex}</span>
            </li>
          ))}
        </ul>
        {sheet.notes.length > 0 && (
          <ul className={styles.notes} aria-label="Other sizes">
            {sheet.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        <p className={shared.mono}>Measured in flag units, the way official flag specifications are drawn.</p>
      </div>
    </div>
  );
}
