import type { KeyboardEvent } from 'react';
import { AboutPanel, InWordsPanel, SimilarPanel, TipsPanel } from '../slots';
import { useEditor, type Tab } from '../store';
import styles from './InfoPanel.module.css';
import ui from './ui.module.css';

const TABS: ReadonlyArray<[Tab, string]> = [
  ['similar', 'Similar flags'],
  ['tips', 'Tips'],
  ['about', 'About'],
];

export function InfoPanel() {
  const { doc, dry, selectedLayerId, tab, select, setDoc, setTab } = useEditor();
  const onKeyDown = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    const [next] = TABS[(TABS.findIndex(([id]) => id === tab) + by + TABS.length) % TABS.length]!;
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <>
      <section className={ui.section} aria-labelledby="in-words">
        <h2 id="in-words" className={ui.heading}>In words</h2>
        <InWordsPanel doc={doc} selectedLayerId={selectedLayerId} onSelectLayer={select} />
      </section>
      <section className={`${ui.section} ${styles.last}`} aria-label="More about this flag">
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
        <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'similar' && <SimilarPanel doc={doc} dry={dry} />}
          {tab === 'tips' && <TipsPanel doc={doc} dry={dry} onApply={(next) => setDoc(next)} />}
          {tab === 'about' && <AboutPanel doc={doc} />}
        </div>
      </section>
    </>
  );
}
