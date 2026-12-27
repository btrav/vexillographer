import { applyVariant, currentVariant, detectLayout, getLayout, LAYOUTS } from '@vexillographer/flag-core';
import { useEffect, useRef } from 'react';
import { LAYOUT_GROUPS } from '../lib/editing';
import { useEditor } from '../store';
import { FlagThumb } from './FlagSvg';
import { onRovingKeys } from './roving';
import styles from './LayoutPicker.module.css';
import ui from './ui.module.css';

const THUMBS = new Map(LAYOUTS.map((l) => [l.id, l.create()]));

export function LayoutPicker() {
  const { doc, pickLayout, setDoc } = useEditor();
  const current = detectLayout(doc);
  const layout = current && getLayout(current);
  const variant = layout && currentVariant(doc, layout);
  const scroller = useRef<HTMLDivElement>(null);

  // Bring the current layout into view inside the list, without moving the page.
  useEffect(() => {
    const box = scroller.current;
    const card = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !card) return;
    const b = box.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    if (c.top < b.top + 40) box.scrollTop += c.top - b.top - 44;
    else if (c.bottom > b.bottom) box.scrollTop += c.bottom - b.bottom + 16;
    if (c.left < b.left) box.scrollLeft += c.left - b.left - 16;
    else if (c.right > b.right) box.scrollLeft += c.right - b.right + 16;
  }, [current]);

  return (
    <section className={ui.section} aria-labelledby="step-layout">
      <h2 id="step-layout" className={ui.heading}>1. Pick a layout</h2>
      <div ref={scroller} role="toolbar" aria-label="Layouts" className={styles.scroller} onKeyDown={onRovingKeys}>
        {LAYOUT_GROUPS.map((group, g) => (
          <div key={group.name} role="group" aria-label={group.name}>
            <h3 className={styles.groupName}>{group.name}</h3>
            <div className={styles.cards}>
              {group.ids.map((id, i) => {
                const l = getLayout(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className={styles.card}
                    aria-pressed={id === current}
                    tabIndex={id === current || (!current && g + i === 0) ? 0 : -1}
                    onClick={() => id !== current && pickLayout(id)}
                  >
                    <FlagThumb doc={THUMBS.get(id)!} className={styles.thumb} />
                    <span className={ui.term}>{l.term}</span>
                    <span className={ui.explanation}>{l.explanation}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {layout && layout.variants.length > 0 && (
        <div role="group" aria-label={`Kinds of ${layout.term.toLowerCase()}`} className={styles.variants}>
          {layout.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              className={ui.button}
              aria-pressed={v.id === variant}
              onClick={() => v.id !== variant && setDoc(applyVariant(doc, v.id))}
            >
              <span className={ui.term}>{v.term}</span>
              <span className={ui.explanation}>{v.explanation}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
