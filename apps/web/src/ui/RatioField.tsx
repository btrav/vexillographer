import { LIMITS } from '@vexillographer/flag-core';
import { useRef, useState } from 'react';
import { parseExpression } from '../lib/expression';
import { useEditor } from '../store';
import styles from './Stage.module.css';
import ui from './ui.module.css';

const PRESETS = ['2:3', '1:2', '3:5', '1:1'];

/** Height and length are typed as a pair and applied together, so "10" on the way to 10:19 is no error. */
export function RatioField() {
  const { doc, setDoc } = useEditor();
  const { h, w } = doc.ratio;
  const [draft, setDraft] = useState<{ h: string; w: string } | null>(null);
  const [error, setError] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const now = `${h}:${w}`;
  const [shown, setShown] = useState(now);
  if (shown !== now) {
    setShown(now);
    setDraft(null);
    setError('');
  }
  const text = draft ?? { h: String(h), w: String(w) };

  const set = (nh: number, nw: number) => {
    setDraft(null);
    setError('');
    if (nh !== h || nw !== w) setDoc({ ...doc, ratio: { h: nh, w: nw } });
  };
  const apply = () => {
    if (!draft) return;
    const nh = parseExpression(draft.h);
    const nw = parseExpression(draft.w);
    if (nh === null || nw === null || ![nh, nw].every((n) => Number.isInteger(n) && n >= 1 && n <= 1000)) {
      setError('Use whole numbers from 1 to 1000.');
    } else if (nw / nh < LIMITS.aspect.min || nw / nh > LIMITS.aspect.max) {
      setError('The length can be from half the height to four times the height.');
    } else set(nh, nw);
  };
  const input = (side: 'h' | 'w', label: string) => (
    <input
      className={ui.input}
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? 'ratio-error' : undefined}
      autoComplete="off"
      inputMode="numeric"
      value={text[side]}
      data-native-undo={draft ? '' : undefined}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft({ ...text, [side]: e.target.value })}
      onKeyDown={(e) => {
        if (e.key === 'Enter') apply();
        if (e.key === 'Escape') {
          setDraft(null);
          setError('');
        }
      }}
    />
  );

  return (
    <div
      ref={box}
      role="group"
      aria-label="Ratio, height to length"
      className={`${styles.ratioBox} ${styles.ratio}`}
      onBlur={(e) => !box.current?.contains(e.relatedTarget) && apply()}
    >
      <span aria-hidden="true">Height : length</span>
      {input('h', 'Height')}
      <span aria-hidden="true">:</span>
      {input('w', 'Length')}
      <select
        className={ui.select}
        aria-label="Common ratios"
        value={PRESETS.includes(now) ? now : ''}
        onChange={(e) => {
          const [a, b] = e.target.value.split(':').map(Number);
          if (a && b) set(a, b);
        }}
      >
        <option value="" disabled>Other</option>
        {PRESETS.map((p) => <option key={p}>{p}</option>)}
      </select>
      {error && <p id="ratio-error" role="alert" className={ui.error}>{error}</p>}
    </div>
  );
}
