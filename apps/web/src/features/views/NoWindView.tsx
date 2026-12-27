import type { FlagDoc } from '@vexillographer/flag-core';
import { useMemo, useRef, type CSSProperties } from 'react';
import { Backdrop, BackgroundPicker, useSurroundings, type Surroundings } from './BackgroundPicker';
import { pose } from './breeze';
import { inEvening } from './evening';
import { colorless, faded } from './fade';
import { FlagPicture } from './FlagPicture';
import styles from './NoWindView.module.css';
import { sewn } from './rasterize';
import { frameLimp, FRONT } from './scene';
import { drawStill } from './still';
import { pixels, useStill } from './useStill';
import shared from './views.module.css';

/**
 * Distance in meters, height in CSS pixels of a flag 1 m tall for eyes 50 cm from the screen, and how far across
 * the scene it stands. The style sheet does the rest of the perspective: a pole 6 m tall, seen from 1.7 m up.
 */
const FAR = [[50, 38, 46], [100, 19, 70], [200, 9.5, 86.5]] as const;

/** The flag at its least impressive: limp, far away, faded and without color. */
export function NoWindView({ doc, dry }: { doc: FlagDoc; dry: boolean }) {
  const surroundings = useSurroundings();
  const { background, evening } = surroundings;
  const name = doc.name || 'Your flag';
  const pale = useMemo(() => faded(doc), [doc]);
  const far = useMemo(() => (evening ? inEvening(doc) : doc), [doc, evening]);
  const gray = useMemo(() => colorless(doc), [doc]);
  return (
    <div className={shared.view} style={{ '--ratio': doc.ratio.w / doc.ratio.h } as CSSProperties}>
      <div className={styles.layout}>
        <div className={`${shared.scene} ${styles.scene}`} data-background={background} data-evening={evening || undefined}>
          <Backdrop background={background} />
          <Limp doc={doc} name={name} background={background} evening={evening} />
          <div className={styles.distance} role="img" aria-label={`${name} as it looks from 50, 100 and 200 meters`}>
            {FAR.map(([meters, height, across]) => (
              <div key={meters} className={styles.far} data-meters={meters} style={{ '--meter': height, '--across': `${across}%` } as CSSProperties}>
                <div className={styles.pole}>
                  <FlagPicture doc={far} className={styles.flag} />
                </div>
                <span className={styles.card}>{meters} m</span>
              </div>
            ))}
          </div>
        </div>
        <BackgroundPicker doc={doc} dry={dry} {...surroundings} />
        <div className={styles.others}>
          <figure>
            <FlagPicture doc={pale} className={styles.picture} title={`${name}, faded by the sun`} />
            <figcaption>
              Faded by the sun
              <small>An illustration</small>
            </figcaption>
          </figure>
          <figure>
            <FlagPicture doc={gray} className={styles.picture} title={`${name} in shades of gray`} />
            <figcaption>
              Without color
              <small>Each gray as bright as its color</small>
            </figcaption>
          </figure>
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

/** The scene of the Waving view when the wind is gone. */
function Limp({ doc, name, background, evening }: { doc: FlagDoc; name: string } & Surroundings) {
  const ref = useRef<HTMLCanvasElement>(null);
  const flag = useMemo(() => sewn(doc), [doc]);
  useStill(
    ref,
    (canvas) => {
      const { pole, ...framing } = frameLimp(flag.canvas.width / flag.canvas.height, canvas.clientWidth, canvas.clientHeight, pixels(canvas, '--foot'));
      drawStill(canvas, flag, pose(0), FRONT, framing, evening);
      canvas.parentElement!.style.setProperty('--clear', `${pole}px`);
    },
    [flag, background, evening],
  );
  return (
    <div className={styles.limp}>
      <canvas ref={ref} role="img" aria-label={`${name} hanging limp from a pole`} />
      <span className={styles.card}>Hanging limp</span>
    </div>
  );
}
