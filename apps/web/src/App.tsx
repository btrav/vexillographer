import { describe, REFERENCE_FLAGS, verdict } from '@flag-maker/flag-core';
import { useEffect } from 'react';
import { LearnCard } from './features/learn';
import { BrokenLinkNotice, ShareDialog, SharedFlagBanner } from './features/share';
import { MashupDialog, mashupStatus } from './features/views';
import { startNewFlag } from './session';
import { useDry, useEditor } from './store';
import { ColorPanel } from './ui/ColorPanel';
import { Footer } from './ui/Footer';
import { Header, PITCH, StatusStrip } from './ui/Header';
import { InfoPanel } from './ui/InfoPanel';
import { LayoutPicker } from './ui/LayoutPicker';
import { PartsPanel } from './ui/PartsPanel';
import { Stage } from './ui/Stage';
import { PHONE, useMedia } from './ui/useMedia';
import styles from './App.module.css';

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
  const broken = useEditor((s) => (s.arrival?.kind === 'broken' ? s.arrival.reason : null));
  if (broken === null) return <Editor />;
  return (
    <div className={styles.app}>
      <main className={styles.broken}>
        <h1 className={styles.brokenPitch}>{PITCH}</h1>
        <BrokenLinkNotice reason={broken} onStartNew={startNew} />
      </main>
      <Footer />
    </div>
  );
}

function Editor() {
  useUndoKeys();
  const phone = useMedia(PHONE);
  const shared = useEditor((s) => s.arrival?.kind === 'shared');
  const steps = (
    <div key="steps" className={styles.steps}>
      <LayoutPicker />
      <PartsPanel />
    </div>
  );
  const stage = (
    <main key="stage" className={styles.stage}>
      <Stage />
      <LearnCard />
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
      <MashupDialog
        doc={doc}
        candidates={REFERENCE_FLAGS}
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
  if (dialog === 'share') {
    const { fact, dryLine } = verdict(doc);
    return <ShareDialog doc={doc} verdict={fact} description={describe(doc)} dryLine={dry ? dryLine : ''} onClose={close} />;
  }
  return null;
}
