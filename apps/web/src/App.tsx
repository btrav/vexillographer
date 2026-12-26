import { useEffect } from 'react';
import { useEditor } from './store';
import { ColorPanel } from './ui/ColorPanel';
import { Header, StatusStrip } from './ui/Header';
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

export function App() {
  useUndoKeys();
  const phone = useMedia(PHONE);
  const steps = (
    <div key="steps" className={styles.steps}>
      <LayoutPicker />
      <PartsPanel />
    </div>
  );
  const stage = (
    <main key="stage" className={styles.stage}>
      <Stage />
    </main>
  );
  return (
    <div className={styles.app}>
      <Header />
      <StatusStrip />
      <div className={styles.columns}>
        {/* The order in the document follows the order on screen, so that Tab does too. */}
        {phone ? [stage, steps] : [steps, stage]}
        <div className={styles.panels}>
          <ColorPanel />
          <InfoPanel />
        </div>
      </div>
    </div>
  );
}
