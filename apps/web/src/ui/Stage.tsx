import { flagBox } from '@vexillographer/flag-core';
import { useState, type CSSProperties } from 'react';
import { VerdictStrip } from '../features/similarity';
import { FIRST_WAVE, MeasurementsView, NoWindView, WavingView, type Backdrop } from '../features/views';
import { useDry, useEditor, type View } from '../store';
import { VISIONS, type Vision } from './colorVision';
import { FlagCanvas } from './FlagCanvas';
import { RatioField } from './RatioField';
import { PHONE, useMedia } from './useMedia';
import { WallLabel } from './WallLabel';
import styles from './Stage.module.css';
import ui from './ui.module.css';

const VIEWS: ReadonlyArray<[View, string]> = [
  ['flat', 'Flat'],
  ['waving', 'Waving'],
  ['no-wind', 'No wind'],
  ['measurements', 'Measurements'],
];
const BACKDROPS = [
  ['white', 'White', '#FFFFFF'],
  ['gray', 'Gray', '#A0A0A0'],
  ['black', 'Black', '#000000'],
] as const;
/** From this length on, a flag gains more by the full width of the wall than by a label at its side. */
const LONG = 1.8;

/** Center column: views, and the flag on the wall with its label. */
export function Stage() {
  const { doc, view, setView } = useEditor();
  const dry = useDry();
  const [backdrop, setBackdrop] = useState<Backdrop>('gray');
  const [wave, setWave] = useState(FIRST_WAVE);
  const [vision, setVision] = useState<Vision>('full');
  const phone = useMedia(PHONE);
  const box = flagBox(doc);
  const aspect = box.w / box.h;
  const flat = view === 'flat';

  return (
    <>
      <div className={styles.toolbar}>
        <div role="group" aria-label="View" className={styles.views}>
          {VIEWS.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {name}
            </button>
          ))}
        </div>
        <History />
        {!phone && <RatioField />}
      </div>
      <h2 className={ui.srOnly}>Your flag</h2>
      <div
        className={flat ? styles.wall : styles.otherView}
        data-backdrop={backdrop}
        data-label={aspect >= LONG ? 'below' : 'beside'}
        style={{ '--aspect': aspect } as CSSProperties}
      >
        <div className={styles.hang}>
          {/* The other views bring their own mat. */}
          <div id="flag" tabIndex={-1} className={flat ? styles.canvas : styles.view}>
            {view === 'flat' && <FlagCanvas vision={vision} />}
            {view === 'waving' && <WavingView doc={doc} dry={dry} backdrop={backdrop} wave={wave} onWave={setWave} />}
            {view === 'no-wind' && <NoWindView doc={doc} dry={dry} backdrop={backdrop} />}
            {view === 'measurements' && <MeasurementsView doc={doc} />}
          </div>
          {flat && (
            <div className={styles.edges}>
              <span>← Hoist<span className={styles.gloss}> (the pole side)</span></span>
              <div className={styles.looks}>
                <div role="group" aria-label="Background behind the flag" className={styles.backdrop}>
                  {BACKDROPS.map(([id, name, dot]) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={name}
                      title={`${name} background`}
                      aria-pressed={backdrop === id}
                      style={{ '--dot': dot } as CSSProperties}
                      onClick={() => setBackdrop(id)}
                    />
                  ))}
                </div>
                <VisionSelect vision={vision} onChange={setVision} />
              </div>
              <span className={styles.fly}>Fly<span className={styles.gloss}> (the free end)</span>{'\u00a0'}→</span>
              {vision !== 'full' && <p className={styles.seenAs}>Seen as: {VISIONS.find((v) => v.id === vision)!.name}</p>}
            </div>
          )}
          <div className={styles.label}>
            <WallLabel withRatio={phone} />
          </div>
        </div>
      </div>
    </>
  );
}

const ARROW = 'M7 4 3 8l4 4M3.5 8H12a4.5 4.5 0 0 1 0 9H9';

function History() {
  const { undo, redo } = useEditor();
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const arrow = (name: string, enabled: boolean, onClick: () => void) => (
    <button type="button" aria-label={name} title={name} disabled={!enabled} onClick={onClick}>
      <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true" data-mirrored={name === 'Redo' || undefined}>
        <path d={ARROW} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
  return (
    <div role="group" aria-label="History" className={styles.history}>
      {arrow('Undo', canUndo, undo)}
      {arrow('Redo', canRedo, redo)}
    </div>
  );
}

/** A menu with its value in words, or on a phone an eye that opens the same menu. */
function VisionSelect({ vision, onChange }: { vision: Vision; onChange(vision: Vision): void }) {
  return (
    <span className={styles.vision} data-changed={vision !== 'full' || undefined}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M2 12c3-5 6.300-7 10-7s7 2 10 7c-3 5-6.300 7-10 7s-7-2-10-7z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3.200" fill="currentColor" />
      </svg>
      <select
        className={ui.select}
        aria-label="Color vision preview"
        title="See the flag roughly as people with color blindness do. This does not change the flag."
        value={vision}
        onChange={(e) => onChange(e.target.value as Vision)}
      >
        {VISIONS.map((v) => (
          <option key={v.id} value={v.id}>{v.name}</option>
        ))}
      </select>
    </span>
  );
}

/** Which real flags the design is closest to, as a headline. */
export function VerdictLine({ className }: { className?: string }) {
  const { doc, setTab } = useEditor();
  const dry = useDry();
  // The tabs can be far below the button, so the page goes there too.
  const seeWhy = () => {
    setTab('similar');
    requestAnimationFrame(() => document.getElementById('tab-similar')?.focus());
  };
  return (
    <section aria-label="Verdict" className={`${styles.verdict} ${className ?? ''}`}>
      <VerdictStrip doc={doc} dry={dry} onSeeWhy={seeWhy} />
    </section>
  );
}
