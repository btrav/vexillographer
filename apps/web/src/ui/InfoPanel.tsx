import type { KeyboardEvent } from 'react';
import { AboutPanel, InWordsPanel, TipsPanel } from '../features/heraldry';
import { SimilarPanel } from '../features/similarity';
import { useDry, useEditor, type Tab } from '../store';
import styles from './InfoPanel.module.css';
import ui from './ui.module.css';

const TABS: ReadonlyArray<[Tab, string]> = [
  ['similar', 'Similar flags'],
  ['tips', 'Tips'],
  ['about', 'About'],
];

/** The flag in plain words and as a blazon. */
export function InWords() {
  const { doc, selectedLayerId, select } = useEditor();
  return (
    <section className={ui.section} aria-labelledby="in-words">
      <h2 id="in-words" className={ui.heading}>In words</h2>
      <InWordsPanel doc={doc} selectedLayerId={selectedLayerId} onSelectLayer={select} />
    </section>
  );
}

/** Similar flags, tips and background, behind three tabs. */
export function MoreAboutFlag({ className }: { className?: string }) {
  const { doc, tab, setDoc, setTab } = useEditor();
  const dry = useDry();
  const onKeyDown = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    const [next] = TABS[(TABS.findIndex(([id]) => id === tab) + by + TABS.length) % TABS.length]!;
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <section className={className} aria-label="More about this flag">
      <h2 className={ui.srOnly}>More about this flag</h2>
      <div role="tablist" aria-label="More about this flag" className={styles.tabs} onKeyDown={onKeyDown}>
        {TABS.map(([id, name]) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="tab-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 'similar' && <SimilarPanel doc={doc} dry={dry} />}
        {tab === 'tips' && <TipsPanel doc={doc} dry={dry} onApply={(next) => setDoc(next)} />}
        {tab === 'about' && <AboutPanel doc={doc} />}
      </div>
    </section>
  );
}
