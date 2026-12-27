import type { FlagDoc } from '@vexillographer/flag-core';
import { useMemo, useRef, type CSSProperties } from 'react';
import { pose } from './breeze';
import { colorless, faded } from './fade';
import { FlagPicture } from './FlagPicture';
import styles from './NoWindView.module.css';
import { sewn } from './rasterize';
import { frameLimp, FRONT } from './scene';
import { drawStill } from './still';
import { useStill } from './useStill';
import type { Backdrop } from './wave';
import shared from './views.module.css';

/** Distance in meters and height in CSS pixels of a flag 1 m tall, for eyes 50 cm from the screen. */
const FAR: ReadonlyArray<readonly [number, number]> = [[50, 38], [100, 19], [200, 9]];

/** The flag at its least impressive: limp, far away, faded and without color. */
export function NoWindView({ doc, dry, backdrop }: { doc: FlagDoc; dry: boolean; backdrop: Backdrop }) {
  const name = doc.name || 'Your flag';
  const pale = useMemo(() => faded(doc), [doc]);
  const gray = useMemo(() => colorless(doc), [doc]);
  return (
    <div className={shared.view}>
      <div className={`${shared.mat} ${styles.mat}`} data-backdrop={backdrop}>
        <div className={styles.figures}>
          <Limp doc={doc} name={name} backdrop={backdrop} />
          <div className={styles.others} style={{ '--ratio': doc.ratio.w / doc.ratio.h } as CSSProperties}>
            <figure className={`${styles.figure} ${styles.far}`}>
              <div className={styles.strip} role="img" aria-label={`${name} as it looks from 50, 100 and 200 meters`}>
                {FAR.map(([meters, height]) => (
                  <div key={meters} className={styles.spot}>
                    <div style={{ height }}>
                      <FlagPicture doc={doc} className={`${styles.picture} ${height > 9 ? styles.edged : styles.faint}`} />
                    </div>
                    <span className={shared.mono}>{meters} m</span>
                  </div>
                ))}
              </div>
              <figcaption>
                Far away
                <small>For a flag 1 meter tall, with your screen at arm’s length.</small>
              </figcaption>
            </figure>
            <figure className={styles.figure}>
              <FlagPicture doc={pale} className={`${styles.picture} ${styles.edged}`} title={`${name}, faded by the sun`} />
              <figcaption>Faded by the sun (illustration)</figcaption>
            </figure>
            <figure className={styles.figure}>
              <FlagPicture doc={gray} className={`${styles.picture} ${styles.edged}`} title={`${name} in shades of gray`} />
              <figcaption>Without color</figcaption>
            </figure>
          </div>
        </div>
      </div>
      <div className={shared.footer}>
        <p className={shared.serif}>
          A good flag is still recognizable limp, far away, faded, or without its color.
          {dry && ' Most flags spend their lives like this.'}
        </p>
      </div>
    </div>
  );
}

/** Room for the caption under the hem, in CSS pixels. */
const FOOT = 34;

/** The scene of the Waving view when the wind is gone. The pole runs down past the caption to the edge of the mat. */
function Limp({ doc, name, backdrop }: { doc: FlagDoc; name: string; backdrop: Backdrop }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const flag = useMemo(() => sewn(doc), [doc]);
  useStill(
    ref,
    (canvas) => {
      const { hem, pole, ...framing } = frameLimp(flag.canvas.width / flag.canvas.height, canvas.clientWidth, canvas.clientHeight, FOOT);
      drawStill(canvas, flag, pose(0), FRONT, framing);
      const { style } = canvas.parentElement!;
      style.setProperty('--hem', `${hem}px`);
      style.setProperty('--clear', `${pole}px`);
    },
    [flag, backdrop],
  );
  return (
    <figure className={styles.limp}>
      <canvas ref={ref} role="img" aria-label={`${name} hanging limp from a pole`} />
      <figcaption>Hanging limp</figcaption>
    </figure>
  );
}
