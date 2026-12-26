import { useState, type CSSProperties } from 'react';
import { MeasurementsView, NoWindView, VerdictStrip, WavingView } from '../slots';
import { useEditor, type View } from '../store';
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
  const { doc, dry, view, setView, undo, redo } = useEditor();
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const [backdrop, setBackdrop] = useState<(typeof BACKDROPS)[number][0]>('gray');
  const phone = useMedia(PHONE);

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
      <div className={`${styles.mat} ${view === 'flat' ? styles.sticky : ''}`} data-backdrop={backdrop}>
        {view === 'flat' && <FlagCanvas />}
        {view === 'waving' && <WavingView doc={doc} />}
        {view === 'no-wind' && <NoWindView doc={doc} dry={dry} />}
        {view === 'measurements' && <MeasurementsView doc={doc} />}
      </div>
      {view === 'flat' && (
        <div className={`${styles.mat} ${styles.edges}`} data-backdrop={backdrop}>
          <span>← Hoist (the pole side)</span>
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
          <span className={styles.fly}>Fly (the free end){'\u00a0'}→</span>
        </div>
      )}
      <section aria-label="Verdict" aria-live="polite" className={styles.verdict}>
        <VerdictStrip doc={doc} dry={dry} />
      </section>
      {phone && <RatioField />}
    </>
  );
}
