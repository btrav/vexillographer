import { useState, type CSSProperties } from 'react';
import { VerdictStrip } from '../features/similarity';
import { FIRST_WAVE, MeasurementsView, NoWindView, WavingView, type Backdrop } from '../features/views';
import { useDry, useEditor, type View } from '../store';
import { VISIONS, type Vision } from './colorVision';
import { FlagCanvas } from './FlagCanvas';
import { RatioField } from './RatioField';
import { PHONE, useMedia } from './useMedia';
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

/** Center column: views, the flag on its mat, and the verdict. */
export function Stage() {
  const { doc, view, setView, setTab, undo, redo } = useEditor();
  const dry = useDry();
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const [backdrop, setBackdrop] = useState<Backdrop>('gray');
  const [wave, setWave] = useState(FIRST_WAVE);
  const [vision, setVision] = useState<Vision>('full');
  const phone = useMedia(PHONE);

  // On a phone the tabs are far below the button, so the page goes there too.
  const seeWhy = () => {
    setTab('similar');
    requestAnimationFrame(() => document.getElementById('tab-similar')?.focus());
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div role="group" aria-label="View" className={styles.group}>
          {VIEWS.map(([id, name]) => (
            <button key={id} type="button" className={ui.button} aria-pressed={view === id} onClick={() => setView(id)}>
              {name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="History" className={styles.group}>
          <button type="button" className={ui.button} disabled={!canUndo} onClick={undo}>Undo</button>
          <button type="button" className={ui.button} disabled={!canRedo} onClick={redo}>Redo</button>
        </div>
        {!phone && <RatioField />}
      </div>
      <h2 className={ui.srOnly}>Your flag</h2>
      {/* The other views bring their own mat. */}
      <div id="flag" tabIndex={-1} className={view === 'flat' ? `${styles.mat} ${styles.sticky}` : styles.view} data-backdrop={backdrop}>
        {view === 'flat' && <FlagCanvas vision={vision} />}
        {view === 'waving' && <WavingView doc={doc} dry={dry} backdrop={backdrop} wave={wave} onWave={setWave} />}
        {view === 'no-wind' && <NoWindView doc={doc} dry={dry} backdrop={backdrop} />}
        {view === 'measurements' && <MeasurementsView doc={doc} />}
      </div>
      {view === 'flat' && (
        <div className={`${styles.mat} ${styles.edges}`} data-backdrop={backdrop}>
          <span className={styles.hoist}>← Hoist (the pole side)</span>
          <span className={styles.fly}>Fly (the free end){'\u00a0'}→</span>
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
            <select
              className={ui.select}
              aria-label="Color vision preview"
              title="See the flag roughly as people with color blindness do. This does not change the flag."
              value={vision}
              onChange={(e) => setVision(e.target.value as Vision)}
            >
              {VISIONS.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <section aria-label="Verdict" className={styles.verdict}>
        <VerdictStrip doc={doc} dry={dry} onSeeWhy={seeWhy} />
      </section>
      {phone && <RatioField />}
    </>
  );
}
