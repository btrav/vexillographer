import { CHARGES, listParts, setHidden } from '@vexillographer/flag-core';
import { useId, useRef, useState } from 'react';
import { capitalized, colorName } from '../lib/colors';
import { addCharge, canAddCharge, moveLayer, ownerId, removeLayer } from '../lib/editing';
import { useEditor } from '../store';
import { onRovingKeys } from './roving';
import { StepHeading } from './StepHeading';
import styles from './PartsPanel.module.css';
import ui from './ui.module.css';

export function PartsPanel() {
  const { doc, selectedLayerId, locked, select, setDoc, toggleLock } = useEditor();
  const list = useRef<HTMLDivElement>(null);
  const parts = listParts(doc);
  const selected = parts.find((p) => p.layerId === selectedLayerId)!;
  const isLocked = locked.includes(ownerId(selectedLayerId));
  const movable = !selected.layerId.startsWith('field.');
  const ownHidden = Boolean([...doc.overlays, ...doc.charges].find((x) => x.id === ownerId(selectedLayerId))?.hidden);
  const back = movable ? moveLayer(doc, selectedLayerId, -1) : null;
  const forward = movable ? moveLayer(doc, selectedLayerId, 1) : null;

  return (
    <section className={ui.section} aria-labelledby="step-part">
      <StepHeading id="step-part" step={2}>Pick a part</StepHeading>
      <div ref={list} role="toolbar" aria-orientation="vertical" aria-label="Parts, from back to front" className={styles.list} onKeyDown={onRovingKeys}>
        {parts.map((p) => (
          <button
            key={p.layerId}
            type="button"
            className={styles.part}
            data-hidden={p.hidden}
            aria-pressed={p.layerId === selectedLayerId}
            tabIndex={p.layerId === selectedLayerId ? 0 : -1}
            onClick={() => select(p.layerId)}
          >
            <span className={styles.swatch} style={{ background: p.hex }} aria-hidden="true" />
            <span>
              <span className={ui.term}>
                {p.term}
                {locked.includes(ownerId(p.layerId)) && ' (locked)'}
                {p.hidden && ' (hidden)'}
              </span>
              <span className={ui.explanation}>{p.explanation}</span>
            </span>
            <span className={styles.color}>{capitalized(colorName(p.hex))}</span>
          </button>
        ))}
      </div>
      <div role="group" aria-label={`Actions for ${selected.term}`} className={styles.tools}>
        <div>
          <button type="button" className={ui.quiet} onClick={() => toggleLock(selectedLayerId)}>
            {isLocked ? 'Unlock' : 'Lock'}
          </button>
          {movable && (
            <>
              <button
                type="button"
                className={ui.quiet}
                disabled={isLocked || (selected.hidden && !ownHidden)}
                title={selected.hidden && !ownHidden ? 'It is drawn in a canton that is hidden. Show the canton first.' : undefined}
                onClick={() => setDoc(setHidden(doc, selectedLayerId, !ownHidden))}
              >
                {selected.hidden ? 'Show' : 'Hide'}
              </button>
              <button
                type="button"
                className={ui.quiet}
                disabled={isLocked}
                onClick={() => {
                  setDoc(removeLayer(doc, selectedLayerId));
                  // This button goes away with the part, so hand the focus to the part selected instead.
                  requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus());
                }}
              >
                Remove
              </button>
            </>
          )}
        </div>
        {movable && (
          <div>
            <button type="button" className={ui.quiet} disabled={!back || isLocked} onClick={() => back && setDoc(back)}>
              Send back
            </button>
            <button type="button" className={ui.quiet} disabled={!forward || isLocked} onClick={() => forward && setDoc(forward)}>
              Bring forward
            </button>
          </div>
        )}
        {!movable && <span className={ui.note}>Or click the flag itself.</span>}
      </div>
      <ChargeBrowser />
    </section>
  );
}

function ChargeBrowser() {
  const { doc, setDoc } = useEditor();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = CHARGES.filter((c) => {
    const text = `${c.term} ${c.explanation} ${c.keywords}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const room = canAddCharge(doc);

  return (
    <div className={styles.browser}>
      <button type="button" className={ui.disclosure} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? 'Close the symbols' : 'Add a charge (a symbol)'}
      </button>
      {open && (
        <div id={id} className={styles.found}>
          <input
            type="search"
            className={`${ui.input} ${styles.search}`}
            aria-label="Search symbols"
            placeholder="Search: star, tree, boat"
            value={query}
            data-native-undo=""
            onChange={(e) => setQuery(e.target.value)}
          />
          {!room && <p className={ui.note}>This flag holds as many symbols as it can. Remove one to add another.</p>}
          <div className={styles.symbols}>
            {found.map((c) => (
              <button
                key={c.id}
                type="button"
                className={styles.symbol}
                title={c.explanation}
                aria-label={`Add ${c.term}. ${c.explanation}`}
                disabled={!room}
                onClick={() => {
                  const added = addCharge(doc, c.id);
                  setDoc(added.doc, { select: added.id });
                }}
              >
                <svg viewBox="-0.5 -0.5 1 1" aria-hidden="true">
                  {c.slots.map((s) => <path key={s.name} d={s.d} />)}
                </svg>
                <span className={ui.term}>{c.term}</span>
              </button>
            ))}
          </div>
          <p role="status" className={ui.note}>
            {found.length === 0 ? 'No symbol matches that.' : words.length ? `${found.length} found.` : ''}
          </p>
        </div>
      )}
    </div>
  );
}
