import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { aspectOf, flagDataUrl, rasterize } from './rasterize';
import { useReducedMotion } from './useReducedMotion';
import shared from './views.module.css';
import type { WaveScene } from './waveScene';
import styles from './WavingView.module.css';

const STRIPS = 32;

/** The flag on a pole in the wind, in 3D where the browser can and as a simple ripple where it cannot. */
export function WavingView({ doc }: { doc: FlagDoc }) {
  const holder = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<WaveScene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [wind, setWind] = useState(5);
  const [paused, setPaused] = useState(false);
  const [reverse, setReverse] = useState(false);
  const reduced = useReducedMotion();
  const windId = useId();

  useEffect(() => {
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
        created = createWaveScene(fail);
        element.append(created.canvas);
        observer = new ResizeObserver(() => created!.resize(element.clientWidth, element.clientHeight));
        observer.observe(element);
        setScene(created);
      })
      .catch(fail);
    return () => {
      cancelled = true;
      observer?.disconnect();
      created?.dispose();
      setScene(null);
      setReady(false);
    };
  }, []);

  useEffect(() => {
    if (!scene) return;
    let stale = false;
    rasterize(doc).then(
      (image) => {
        if (stale) return;
        scene.setFlag(image, aspectOf(doc));
        setReady(true);
      },
      () => {
        if (!stale) setFailed(true);
      },
    );
    return () => {
      stale = true;
    };
  }, [scene, doc]);
  useEffect(() => scene?.setWind(wind), [scene, wind]);
  useEffect(() => scene?.setReverse(reverse), [scene, reverse]);
  useEffect(() => scene?.setPlaying(!paused && !reduced), [scene, paused, reduced]);

  const in3d = ready && !failed;
  const name = doc.name || 'Your flag';
  const label = `${name} on a pole, ${reduced || paused ? 'still' : 'waving in the wind'}${reverse ? ', seen from the other side' : ''}`;

  return (
    <div className={shared.view}>
      <div className={shared.stage}>
        <div className={styles.scene} role="img" aria-label={label}>
          <div ref={holder} className={styles.canvas} hidden={!in3d} />
          {/* Until the 3D view is up, a still of the same flag holds its place. */}
          {!in3d && <Ripple doc={doc} wind={wind} moving={failed && !paused && !reduced} reverse={reverse} />}
        </div>
      </div>
      <div className={shared.footer}>
        <div className={shared.controls}>
          {!reduced && (
            <button type="button" className={shared.button} onClick={() => setPaused(!paused)}>
              {paused ? 'Play' : 'Pause'}
            </button>
          )}
          <button type="button" className={shared.button} onClick={() => setReverse(!reverse)}>
            {reverse ? 'See the front' : 'See the other side'}
          </button>
          <span className={styles.wind}>
            <label htmlFor={windId}>Wind</label>
            <input
              id={windId}
              className={shared.range}
              type="range"
              min={1}
              max={10}
              step={1}
              value={wind}
              aria-valuetext={`${wind} of 10`}
              onChange={(e) => setWind(Number(e.target.value))}
            />
            <span className={shared.mono} aria-hidden="true">
              {wind} of 10
            </span>
          </span>
        </div>
        {reduced && <p className={shared.note}>Your device asks for reduced motion, so the flag stays still.</p>}
        {failed && <p className={shared.note}>This browser cannot show the 3D version, so here is a simpler one.</p>}
      </div>
    </div>
  );
}

interface RippleProps {
  doc: FlagDoc;
  wind: number;
  moving: boolean;
  reverse: boolean;
}

/** The flag cut into upright strips that bob in turn, more toward the fly. Needs nothing but CSS. */
function Ripple({ doc, wind, moving, reverse }: RippleProps) {
  const url = useMemo(() => flagDataUrl(doc), [doc]);
  const aspect = aspectOf(doc);
  const duration = 3.4 - wind * 0.26;
  return (
    <div className={styles.ripple} style={{ transform: reverse ? 'scaleX(-1)' : undefined, '--aspect': aspect } as CSSProperties}>
      <div className={styles.pole} />
      <div className={styles.cloth}>
        {Array.from({ length: STRIPS }, (_, i) => (
          <div
            key={i}
            className={styles.strip}
            style={
              {
                backgroundImage: `url("${url}")`,
                backgroundSize: `${STRIPS * 100}% 100%`,
                backgroundPosition: `${(i / (STRIPS - 1)) * 100}% 0`,
                '--lift': `${((i / STRIPS) * (1.5 + wind * 0.45)).toFixed(2)}%`,
                animationDuration: `${duration.toFixed(2)}s`,
                animationDelay: `${((i / STRIPS) * duration * 1.1 - duration * 2).toFixed(3)}s`,
                animationPlayState: moving ? 'running' : 'paused',
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
