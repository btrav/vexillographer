import { getSwatch, listParts, luminanceRatio, PALETTE, setLayerColor, tinctureCheck, tinctureOf } from '@vexillographer/flag-core';
import { useId, useMemo, useState } from 'react';
import { describeColor, parseHex, toRgb } from '../lib/colors';
import { ownerId } from '../lib/editing';
import { useEditor } from '../store';
import { Inspector } from './Inspector';
import { onRovingKeys } from './roving';
import { StepHeading } from './StepHeading';
import styles from './ColorPanel.module.css';
import ui from './ui.module.css';

export function ColorPanel() {
  const { doc, selectedLayerId, locked, setDoc } = useEditor();
  const [details, setDetails] = useState(false);
  const part = listParts(doc).find((p) => p.layerId === selectedLayerId)!;
  const isLocked = locked.includes(ownerId(selectedLayerId));
  const tincture = tinctureOf(part.hex);
  const near = getSwatch(tincture.swatchId);
  const exact = near.hex === part.hex;
  /** Swatches that would leave this part light next to dark on every side. A hint: any color can be chosen. */
  const alternating = useMemo(() => new Set(PALETTE.map((s) => s.hex).filter(tinctureCheck(doc, selectedLayerId))), [doc, selectedLayerId]);
  const hintId = useId();
  const paint = (hex: string, coalesceKey?: string) => setDoc(setLayerColor(doc, selectedLayerId, hex), coalesceKey ? { coalesceKey } : {});

  return (
    <section className={ui.section} aria-labelledby="step-color">
      <StepHeading id="step-color" step={3}>Choose its color</StepHeading>
      <p className={styles.current}>
        <strong>{part.term}</strong> is {describeColor(part.hex)}
      </p>
      <div role="toolbar" aria-label={`Color of ${part.term}`} className={styles.swatches} onKeyDown={onRovingKeys}>
        {PALETTE.map((s) => {
          const marked = alternating.has(s.hex);
          return (
            <button
              key={s.id}
              type="button"
              className={styles.swatch}
              style={{ background: s.hex }}
              aria-label={s.name}
              title={marked ? `${s.name}: light next to dark` : s.name}
              aria-describedby={marked ? hintId : undefined}
              aria-pressed={s.hex === part.hex}
              tabIndex={s === near ? 0 : -1}
              disabled={isLocked}
              onClick={() => paint(s.hex)}
            >
              {marked && <span className={styles.dot} style={{ background: luminanceRatio(s.hex, '#111111') >= 4.5 ? '#111111' : '#FFFFFF' }} />}
            </button>
          );
        })}
      </div>
      {alternating.size > 0 && (
        <p className={`${ui.note} ${styles.hint}`}>
          <span className={styles.dot} aria-hidden="true" />
          <span id={hintId}>Keeps light next to dark</span>
        </p>
      )}
      <HexField key={selectedLayerId} hex={part.hex} disabled={isLocked} onPaint={paint} />
      <div className={styles.rows}>
        <Inspector />
        <button type="button" className={ui.disclosure} aria-expanded={details} onClick={() => setDetails(!details)}>
          {details ? 'Hide color codes' : 'Show color codes and heraldic name'}
        </button>
        {details && (
          <dl className={styles.details}>
            <dt>Hex</dt>
            <dd className={styles.value}>{part.hex}</dd>
            <dt>RGB</dt>
            <dd className={styles.value}>{toRgb(part.hex)}</dd>
            <dt>Heraldic name</dt>
            <dd>
              <span className={styles.serif}>{tincture.tincture}</span>
              {!exact && ' (the nearest)'}
              {tincture.note && <span className={ui.explanation}>{tincture.note}</span>}
            </dd>
            <dt>Group</dt>
            <dd>{tincture.light ? (tincture.metal ? 'Light (heralds say “metal”)' : 'Light (though heralds say “color”)') : 'Dark (heralds say “color”)'}</dd>
          </dl>
        )}
      </div>
    </section>
  );
}

function HexField({ hex, disabled, onPaint }: { hex: string; disabled: boolean; onPaint(hex: string, key?: string): void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [shown, setShown] = useState(hex);
  if (shown !== hex) {
    setShown(hex);
    setDraft(null);
    setError(false);
  }
  const apply = () => {
    if (draft === null) return;
    const next = parseHex(draft);
    setError(!next);
    if (!next) return;
    setDraft(null);
    onPaint(next);
  };
  return (
    <div>
      <div className={styles.other}>
        <label htmlFor={id}>Any other color</label>
        <input
          id={id}
          className={`${ui.input} ${styles.hex}`}
          value={draft ?? hex}
          disabled={disabled}
          maxLength={7}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          data-native-undo={draft === null ? undefined : ''}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={apply}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply();
            if (e.key === 'Escape') {
              setDraft(null);
              setError(false);
            }
          }}
        />
        <input
          type="color"
          className={styles.picker}
          aria-label="Pick any color"
          title="Pick any color"
          value={hex.toLowerCase()}
          disabled={disabled}
          onChange={(e) => onPaint(e.target.value, 'color-picker')}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className={ui.error}>
          Use six letters and digits, such as #0039A6.
        </p>
      )}
    </div>
  );
}
