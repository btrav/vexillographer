import type { FlagDoc } from '@vexillographer/flag-core';
import { useId, useRef, type CSSProperties } from 'react';
import { BACKGROUNDS, paintBackground, saveBackground, type BackgroundId } from './background';
import styles from './BackgroundPicker.module.css';
import { FlagPicture } from './FlagPicture';
import { pixels, useStill } from './useStill';

/** Fine enough for any screen. More would only be more to paint. */
const MOST = 2;

interface BackdropProps {
  background: BackgroundId;
  /** Two views of the same place side by side. The other side of the pole faces the second one. */
  side?: 'front' | 'behind';
  /** Go from one side to the other in step with the flag, rather than at once. */
  walk?: boolean;
}

/**
 * The background, behind everything else in its container. Painted when it is chosen or changes size, and
 * then left alone. The style sheet sets the height of the ground as `--ground`.
 */
export function Backdrop({ background, side, walk }: BackdropProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useStill(
    ref,
    (canvas) => {
      const scale = Math.min(window.devicePixelRatio, MOST);
      const width = canvas.clientWidth / (side ? 2 : 1);
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const ground = pixels(canvas, '--ground');
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d')!;
      paintBackground(ctx, background, { width, height, ground, ridge: ground ? 24 : height * 0.07 }, scale);
      if (!side) return;
      // The second view is the first one mirrored, so that no seam shows between them.
      ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
      ctx.drawImage(canvas, 0, 0, canvas.width / 2, canvas.height, 0, 0, canvas.width / 2, canvas.height);
    },
    [background],
  );
  return <canvas ref={ref} className={styles.backdrop} data-side={side} data-walk={walk || undefined} aria-hidden="true" />;
}

/** Five small scenes with the visitor's own flag. Real radio buttons, so that the browser takes care of the keys. */
export function BackgroundPicker({ doc, dry, background, onChange }: { doc: FlagDoc; dry: boolean; background: BackgroundId; onChange(id: BackgroundId): void }) {
  const group = useId();
  const { fact, dry: joke } = BACKGROUNDS.find(({ id }) => id === background)!;
  const choose = (id: BackgroundId) => {
    saveBackground(id);
    onChange(id);
  };
  return (
    <div className={styles.picker} style={{ '--ratio': doc.ratio.w / doc.ratio.h } as CSSProperties}>
      <div role="radiogroup" aria-label="Background" className={styles.choices}>
        {BACKGROUNDS.map(({ id, name }) => (
          <label key={id} className={styles.choice}>
            <input type="radio" name={group} value={id} aria-label={`${name} background`} checked={id === background} onChange={() => choose(id)} />
            <span className={styles.thumb} data-background={id} aria-hidden="true">
              <Thumb id={id} />
              <FlagPicture doc={doc} className={styles.flag} />
            </span>
            {name}
          </label>
        ))}
      </div>
      <p className={styles.caption} aria-live="polite" aria-atomic="true">
        {fact}
        {dry && ` ${joke}`}
      </p>
    </div>
  );
}

/** A thumbnail is a small picture of a scene this large, in CSS pixels. */
const SCENE = { width: 300, height: 190, ground: 0, ridge: 21 };
const SMALLER = 176 / SCENE.width;

function Thumb({ id }: { id: BackgroundId }) {
  const paint = (canvas: HTMLCanvasElement | null) => {
    if (canvas && !canvas.dataset.painted) {
      canvas.dataset.painted = '';
      paintBackground(canvas.getContext('2d')!, id, SCENE, SMALLER);
    }
  };
  return <canvas ref={paint} width={SCENE.width * SMALLER} height={Math.round(SCENE.height * SMALLER)} />;
}
