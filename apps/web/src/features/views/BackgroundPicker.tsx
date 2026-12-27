import type { FlagDoc } from '@vexillographer/flag-core';
import { useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import ui from '../../ui/ui.module.css';
import { BACKGROUNDS, paintBackground, readBackground, readEvening, saveBackground, saveEvening, type BackgroundId } from './background';
import styles from './BackgroundPicker.module.css';
import { inEvening } from './evening';
import { FlagPicture } from './FlagPicture';
import { pixels, useStill } from './useStill';

/** Fine enough for any screen. More would only be more to paint. */
const MOST = 2;

export interface Surroundings {
  readonly background: BackgroundId;
  /** Evening light on the flag. Only ever true at dusk. */
  readonly evening: boolean;
}

/** What surrounds the flag, the same in both views. */
export function useSurroundings() {
  const read = (): Surroundings => ({ background: readBackground(), evening: readEvening() });
  const [now, setNow] = useState(read);
  return {
    ...now,
    onBackground(id: BackgroundId) {
      saveBackground(id);
      setNow(read());
    },
    onEvening(on: boolean) {
      saveEvening(on);
      setNow(read());
    },
  };
}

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

interface PickerProps extends ReturnType<typeof useSurroundings> {
  doc: FlagDoc;
  dry: boolean;
}

/** Six small scenes with the visitor's own flag. Real radio buttons, so that the browser takes care of the keys. */
export function BackgroundPicker({ doc, dry, background, evening, onBackground, onEvening }: PickerProps) {
  const group = useId();
  const { fact, dry: joke } = BACKGROUNDS.find(({ id }) => id === background)!;
  const dim = useMemo(() => (evening ? inEvening(doc) : doc), [doc, evening]);
  const toggle = useRef<HTMLInputElement>(null);
  // Whether there is anything to say when the light is neutral.
  const [changed, setChanged] = useState(evening);
  if (evening && !changed) setChanged(true);
  return (
    <div className={styles.picker} style={{ '--ratio': doc.ratio.w / doc.ratio.h } as CSSProperties}>
      <div role="radiogroup" aria-label="Background" className={styles.choices}>
        {BACKGROUNDS.map(({ id, name }) => (
          <label key={id} className={styles.choice}>
            <input type="radio" name={group} value={id} aria-label={`${name} background`} checked={id === background} onChange={() => onBackground(id)} />
            <span className={styles.thumb} data-background={id} data-evening={(evening && id === 'dusk') || undefined} aria-hidden="true">
              <Thumb id={id} />
              <FlagPicture doc={id === 'dusk' ? dim : doc} className={styles.flag} />
            </span>
            {name}
          </label>
        ))}
      </div>
      <p className={styles.caption} aria-live="polite" aria-atomic="true">
        {fact}
        {dry && ` ${joke}`}
      </p>
      <div className={styles.light}>
        {background === 'dusk' && (
          <label className={ui.check}>
            <input ref={toggle} type="checkbox" checked={evening} onChange={(e) => onEvening(e.target.checked)} />
            Evening light on the flag
          </label>
        )}
        {/* Always there, so that screen readers hear it change. */}
        <p role="status" className={evening ? styles.notice : ui.srOnly}>
          {evening ? 'Colors shifted by evening light. Not for color matching.' : changed && 'The flag is in neutral light again.'}
        </p>
        {evening && (
          <button
            type="button"
            className={`${ui.quiet} ${styles.back}`}
            onClick={() => {
              // The button is about to go, and must not take the focus with it.
              toggle.current?.focus();
              onEvening(false);
            }}
          >
            Back to neutral light
          </button>
        )}
      </div>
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
