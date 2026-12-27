import { applyVariant, currentVariant, detectLayout, getLayout, LAYOUTS, type LayoutId } from '@vexillographer/flag-core';
import { useEffect, useId, useRef, useState } from 'react';
import { ADVANCED_COUNT, ADVANCED_GROUPS, BASIC_LAYOUTS } from '../lib/editing';
import { useEditor } from '../store';
import { FlagThumb } from './FlagSvg';
import { onRovingKeys } from './roving';
import styles from './LayoutPicker.module.css';
import ui from './ui.module.css';

const THUMBS = new Map(LAYOUTS.map((l) => [l.id, l.create()]));

const MORE_KEY = 'vexillographer:more-layouts';
const isAdvanced = (id: LayoutId | null) => id !== null && !BASIC_LAYOUTS.includes(id);

function wasOpen(): boolean {
  try {
    return localStorage.getItem(MORE_KEY) === 'open';
  } catch {
    return false;
  }
}
function remember(open: boolean): void {
  try {
    localStorage.setItem(MORE_KEY, open ? 'open' : 'closed');
  } catch {
    // Private windows can refuse storage. The choice then lasts as long as the page.
  }
}

/** Basic layouts, always on show, and the rest behind a button. Each of the two is one tab stop. */
export function LayoutPicker() {
  const { doc, pickLayout, setDoc } = useEditor();
  const current = detectLayout(doc);
  const layout = current && getLayout(current);
  const variant = layout && currentVariant(doc, layout);
  const [open, setOpen] = useState(() => wasOpen() || isAdvanced(current));
  const [seen, setSeen] = useState(current);
  const scroller = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);
  const moreId = useId();

  // A flag can arrive with an advanced layout from a link, a surprise or an undo. Its card has to be on show.
  if (seen !== current) {
    setSeen(current);
    if (isAdvanced(current)) setOpen(true);
  }

  // Bring the current layout, or the section just opened, into view inside the list, without moving the page.
  useEffect(() => {
    const box = scroller.current;
    const more = toggle.current;
    if (!box || !more) return;
    const b = box.getBoundingClientRect();
    if (toggled.current) {
      toggled.current = false;
      const first = box.querySelector(`[id="${moreId}"] h3`)?.getBoundingClientRect();
      if (!open || !first) return;
      // The button sticks to the bottom of the list, so measure from what comes after it.
      box.scrollTop += first.top - more.offsetHeight - b.top;
      box.scrollLeft += more.getBoundingClientRect().left - b.left - 16;
      return;
    }
    const card = box.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!card) return;
    const c = card.getBoundingClientRect();
    const covered = !isAdvanced(current) && getComputedStyle(more).position === 'sticky' ? more.offsetHeight : 0;
    if (c.top < b.top + 40) box.scrollTop += c.top - b.top - 44;
    else if (c.bottom > b.bottom - covered) box.scrollTop += c.bottom - b.bottom + covered + 16;
    if (c.left < b.left) box.scrollLeft += c.left - b.left - 16;
    else if (c.right > b.right) box.scrollLeft += c.right - b.right + 16;
  }, [current, open, moreId]);

  const group = (name: string, ids: readonly LayoutId[], tabStop: LayoutId) => (
    <div key={name} role="group" aria-label={name}>
      <h3 className={styles.groupName}>{name}</h3>
      <div className={styles.cards}>
        {ids.map((id) => {
          const l = getLayout(id);
          return (
            <button
              key={id}
              type="button"
              className={styles.card}
              aria-pressed={id === current}
              tabIndex={id === tabStop ? 0 : -1}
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
  );
  const advanced = isAdvanced(current);

  return (
    <section className={ui.section} aria-labelledby="step-layout">
      <h2 id="step-layout" className={ui.heading}>1. Pick a layout</h2>
      <div ref={scroller} className={styles.scroller}>
        <div role="toolbar" aria-label="Basic layouts" className={styles.basic} onKeyDown={onRovingKeys}>
          {group('Basic', BASIC_LAYOUTS, current && !advanced ? current : BASIC_LAYOUTS[0]!)}
        </div>
        <button
          ref={toggle}
          type="button"
          className={styles.more}
          aria-expanded={open}
          aria-controls={moreId}
          onClick={() => {
            toggled.current = true;
            setOpen(!open);
            remember(!open);
          }}
        >
          More layouts ({ADVANCED_COUNT})
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" />
          </svg>
        </button>
        <div id={moreId} role="toolbar" aria-label="More layouts" className={styles.advanced} hidden={!open} onKeyDown={onRovingKeys}>
          {open && ADVANCED_GROUPS.map((g) => group(g.name, g.ids, current && advanced ? current : ADVANCED_GROUPS[0]!.ids[0]!))}
        </div>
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
