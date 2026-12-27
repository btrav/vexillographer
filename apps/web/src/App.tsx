import { useEffect } from 'react';
import { AboutPanel, TipsPanel } from './features/heraldry';
import { LearnCard } from './features/learn';
import { BrokenLinkNotice, SharedFlagBanner, UnreadLinkNotice } from './features/share';
import { mashupStatus, MeasurementsView, NoWindView, WavingView } from './features/views';
import { startNewFlag } from './session';
import { useDry, useEditor } from './store';
import { ColorPanel } from './ui/ColorPanel';
import { Footer } from './ui/Footer';
import { Header, PITCH, StatusStrip } from './ui/Header';
import { preloadSizes } from './ui/Inspector';
import { InfoPanel } from './ui/InfoPanel';
import { later, LOST, whenIdle } from './ui/later';
import { LayoutPicker } from './ui/LayoutPicker';
import { PartsPanel } from './ui/PartsPanel';
import { Stage } from './ui/Stage';
import { PHONE, TWO_COLUMNS, useMedia } from './ui/useMedia';
import styles from './App.module.css';

const lost = () => {
  useEditor.getState().setDialog(null);
  useEditor.getState().setStatus(LOST);
};
const ShareThisFlag = later(() => import('./features/share/ShareThisFlag').then((m) => m.ShareThisFlag), { onFail: lost });
const MashupWithRealFlags = later(() => import('./features/similarity/MashupWithRealFlags').then((m) => m.MashupWithRealFlags), { onFail: lost });
/** Small parts that are a click away come along once the page is up. */
export const preloadRest = () =>
  whenIdle(() => {
    preloadSizes();
    for (const view of [MeasurementsView, NoWindView, WavingView, AboutPanel, TipsPanel]) view.preload();
    ShareThisFlag.preload();
    MashupWithRealFlags.preload();
  });

/** Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z and Ctrl+Y, except in a field with unfinished text, which has its own undo. */
function useUndoKeys() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (useEditor.getState().dialog) return;
      if (e.target instanceof HTMLElement && e.target.dataset.nativeUndo !== undefined) return;
      const key = e.key.toLowerCase();
      const redo = (key === 'z' && e.shiftKey) || (key === 'y' && e.ctrlKey);
      if (!redo && key !== 'z') return;
      e.preventDefault();
      if (redo) useEditor.getState().redo();
      else useEditor.getState().undo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

const focusFlag = () => document.getElementById('flag')?.focus();
/** For buttons that disappear when pressed: their focus moves to the flag. */
const startNew = () => {
  startNewFlag();
  requestAnimationFrame(focusFlag);
};

export function App() {
  const arrival = useEditor((s) => s.arrival);
  if (arrival?.kind !== 'broken' && arrival?.kind !== 'unread') return <Editor />;
  return (
    <div className={styles.app}>
      <main className={styles.broken}>
        <h1 className={styles.brokenPitch}>{PITCH}</h1>
        {arrival.kind === 'broken' ? <BrokenLinkNotice reason={arrival.reason} onStartNew={startNew} /> : <UnreadLinkNotice />}
      </main>
      <Footer />
    </div>
  );
}

function Editor() {
  useUndoKeys();
  const phone = useMedia(PHONE);
  // Beneath the flag it would push the panels away, and over them it would cover the flag.
  const noteBesideFlag = useMedia(TWO_COLUMNS);
  const shared = useEditor((s) => s.arrival?.kind === 'shared');
  const steps = (
    <div key="steps" className={styles.steps}>
      <LayoutPicker />
      <PartsPanel />
      {noteBesideFlag && <LearnCard />}
    </div>
  );
  const stage = (
    <main key="stage" className={styles.stage}>
      <Stage />
      {!noteBesideFlag && <LearnCard />}
    </main>
  );
  return (
    <div className={styles.app}>
      {/* A button and not a link: the address bar's fragment holds the flag. */}
      <button type="button" className={styles.skip} onClick={focusFlag}>Skip to the flag</button>
      <Header />
      {shared && <SharedFlagBanner onMakeYourOwn={startNew} />}
      <StatusStrip />
      <div className={styles.columns}>
        {/* The order in the document follows the order on screen, so that Tab does too. */}
        {phone ? [stage, steps] : [steps, stage]}
        <div className={styles.panels}>
          <ColorPanel />
          <InfoPanel />
        </div>
      </div>
      <Footer />
      <Dialogs />
    </div>
  );
}

function Dialogs() {
  const { doc, dialog, setDialog, setDoc, setStatus } = useEditor();
  const dry = useDry();
  const close = () => setDialog(null);
  if (dialog === 'mashup') {
    return (
      <MashupWithRealFlags
        doc={doc}
        onClose={close}
        onPick={(next, sources) => {
          close();
          setDoc(next, { select: 'field.0' });
          const { fact, dryLine } = mashupStatus(sources);
          setStatus(fact, dryLine);
        }}
      />
    );
  }
  return dialog === 'share' ? <ShareThisFlag doc={doc} dry={dry} onClose={close} /> : null;
}
