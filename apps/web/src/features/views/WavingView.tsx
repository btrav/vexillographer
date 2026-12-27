import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Backdrop, BackgroundPicker, useSurroundings, type Surroundings } from './BackgroundPicker';
import { BEAUFORT, inWords } from './beaufort';
import { pose } from './breeze';
import { sameBothSides, sewn } from './rasterize';
import { BEHIND, frameScene, FRONT } from './scene';
import { drawStill, poleColor } from './still';
import { useReducedMotion } from './useReducedMotion';
import { useDark, useStill } from './useStill';
import type { Wave } from './wave';
import shared from './views.module.css';
import type { WaveScene } from './waveScene';
import styles from './WavingView.module.css';

export interface WavingViewProps {
  doc: FlagDoc;
  dry: boolean;
  wave: Wave;
  onWave: (wave: Wave) => void;
}

/** The flag on a pole in the wind: moving in 3D where the browser can and may, and a still of the same scene elsewhere. */
export function WavingView({ doc, dry, wave, onWave }: WavingViewProps) {
  const { force, reverse, paused } = wave;
  const holder = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<WaveScene | null>(null);
  const [failed, setFailed] = useState(false);
  const surroundings = useSurroundings();
  const { background, evening } = surroundings;
  const reduced = useReducedMotion();
  const dark = useDark();
  const windId = useId();
  const start = useRef(wave);
  start.current = wave;

  useEffect(() => {
    // A flag that must hold still needs no 3D, and nothing to download.
    if (reduced) return;
    let cancelled = false;
    let created: WaveScene | undefined;
    let observer: ResizeObserver | undefined;
    const fail = () => {
      if (!cancelled) setFailed(true);
    };
    import('./waveScene')
      .then(({ createWaveScene }) => {
        if (cancelled) return;
        const element = holder.current!;
        created = createWaveScene(start.current.force, start.current.reverse, fail);
        element.append(created.canvas);
        const fit = () => created!.resize(element.clientWidth, element.clientHeight);
        fit();
        observer = new ResizeObserver(fit);
        observer.observe(element);
        setScene(created);
      })
      .catch(fail);
    return () => {
      cancelled = true;
      observer?.disconnect();
      created?.dispose();
      setScene(null);
    };
  }, [reduced]);

  const flag = useMemo(() => sewn(doc), [doc]);
  const same = useMemo(() => sameBothSides(doc), [doc]);
  useEffect(() => scene?.setFlag(flag.canvas), [scene, flag]);
  useEffect(() => scene?.setPole(poleColor(holder.current!)), [scene, dark, background, evening]);
  useEffect(() => scene?.setEvening(evening), [scene, evening]);
  useEffect(() => scene?.setPlaying(!paused), [scene, paused]);
  useEffect(() => scene?.setWind(force), [scene, force]);
  useEffect(() => scene?.setReverse(reverse), [scene, reverse]);

  const in3d = scene !== null && !failed;
  const still = reduced || failed;
  const { name, fact, dry: dryLine } = BEAUFORT[force - 1]!;
  const behind = same
    ? ['This design looks the same from both sides.', 'Efficient.']
    : ['From behind, the design is mirrored. The pole side is now on the right.', 'Half of all flag viewers get this one.'];
  const [plain, joke] = reverse ? behind : [fact, dryLine];
  const label = `${doc.name || 'Your flag'} on a pole, ${still || paused ? 'still,' : 'waving'} in ${inWords(force)}${reverse ? ', seen from behind' : ''}`;

  return (
    <div className={shared.view}>
      <div className={`${shared.scene} ${styles.scene}`} data-background={background} data-evening={evening || undefined} role="img" aria-label={label}>
        {/* Without a moving flag there is no walk to keep up with. */}
        <Backdrop background={background} side={reverse ? 'behind' : 'front'} walk={in3d && !paused} />
        <div ref={holder} className={styles.layer} hidden={!in3d} />
        {!in3d && <Still flag={flag} force={force} reverse={reverse} background={background} evening={evening} />}
      </div>
      <BackgroundPicker doc={doc} dry={dry} {...surroundings} />
      <div className={shared.footer}>
        <div className={styles.controls}>
          {!still && (
            <button type="button" className={shared.button} onClick={() => onWave({ ...wave, paused: !paused })}>
              {paused ? 'Play' : 'Pause'}
            </button>
          )}
          <button type="button" className={`${shared.button} ${styles.side}`} onClick={() => onWave({ ...wave, reverse: !reverse })}>
            {reverse ? 'See the front' : 'See the other side'}
          </button>
          <div className={styles.wind}>
            <label htmlFor={windId}>Wind</label>
            <input
              id={windId}
              className={shared.range}
              type="range"
              min={1}
              max={10}
              step={1}
              value={force}
              aria-valuetext={`Force ${force} of 10, ${name.toLowerCase()}`}
              onChange={(e) => onWave({ ...wave, force: Number(e.target.value) })}
            />
            <span className={styles.ticks} aria-hidden="true" />
            <span className={styles.readout} aria-hidden="true">
              <span>{name}</span> <span className={shared.mono}>Force {force}</span>
            </span>
          </div>
        </div>
        <p className={styles.fact}>
          {plain}
          {dry && <span className={styles.joke}> {joke}</span>}
        </p>
        <p className={styles.scale}>Wind is given on the Beaufort scale, which is judged by what moves.</p>
        {reduced && (
          <p className={shared.note}>Your device asks for less motion, so the flag holds still. The wind setting still changes its shape.</p>
        )}
        {failed && !reduced && <p className={shared.note}>This browser cannot show the 3D version. This is a simpler drawing.</p>}
      </div>
    </div>
  );
}

interface StillProps extends Surroundings {
  flag: CanvasRenderingContext2D;
  force: number;
  reverse: boolean;
}

/** The scene without WebGL, drawn once. */
function Still({ flag, force, reverse, background, evening }: StillProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useStill(
    ref,
    (canvas) => {
      const framing = frameScene(flag.canvas.width / flag.canvas.height, canvas.clientWidth, canvas.clientHeight);
      drawStill(canvas, flag, pose(force), reverse ? BEHIND : FRONT, framing, evening);
    },
    [flag, force, reverse, background, evening],
  );
  return <canvas ref={ref} className={styles.layer} />;
}
