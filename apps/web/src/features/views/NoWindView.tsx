import type { FlagDoc } from '@flag-maker/flag-core';
import { useEffect, useRef } from 'react';
import { drapeSize, drawDrape } from './drape';
import { FlagPicture } from './FlagPicture';
import styles from './NoWindView.module.css';
import { aspectOf, rasterize } from './rasterize';
import shared from './views.module.css';

/** Pixels per flag height in the drape. */
const SCALE = 210;

/** The flag at its least impressive: limp, tiny and faded. */
export function NoWindView({ doc, dry }: { doc: FlagDoc; dry: boolean }) {
  return (
    <div className={shared.view}>
      <div className={shared.stage}>
        <div className={styles.figures}>
          <figure className={styles.figure}>
            <Drape doc={doc} />
            <figcaption>Hanging limp</figcaption>
          </figure>
          <figure className={styles.figure}>
            <FlagPicture doc={doc} className={styles.tiny} title={`${doc.name || 'Your flag'}, very small`} />
            <figcaption>Tiny. Can you still recognize it?</figcaption>
          </figure>
          <figure className={styles.figure}>
            <FlagPicture doc={doc} className={styles.faded} title={`${doc.name || 'Your flag'}, faded by the sun`} />
            <figcaption>Sun-faded (illustration)</figcaption>
          </figure>
        </div>
      </div>
      <div className={shared.footer}>
        <p className={shared.serif}>
          {dry
            ? 'Most flags spend their lives like this. A good one is still recognizable.'
            : 'A good flag is still recognizable with no wind, very small, or faded.'}
        </p>
      </div>
    </div>
  );
}

function Drape({ doc }: { doc: FlagDoc }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = drapeSize(aspectOf(doc));

  useEffect(() => {
    let stale = false;
    rasterize(doc).then(
      (flag) => {
        const canvas = ref.current;
        if (stale || !canvas) return;
        const scale = SCALE * Math.min(3, Math.max(2, window.devicePixelRatio));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        drawDrape(canvas.getContext('2d')!, flag, scale);
      },
      // The browser could not draw the flag as an image; the other two figures do not depend on it.
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [doc, width, height]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`${doc.name || 'Your flag'} hanging limp from a pole`}
      style={{ width: width * SCALE, height: height * SCALE }}
    />
  );
}
