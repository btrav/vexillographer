import { useId, useState } from 'react';
import { formatNumber, parseExpression } from '../lib/expression';
import styles from './Inspector.module.css';
import ui from './ui.module.css';

interface Props {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  integer?: boolean;
  disabled?: boolean;
  /** Returns a reason when the value is refused. */
  onCommit(value: number): string | null;
}

/** Takes numbers, fractions and simple sums. Enter or leaving the field applies; arrow keys and buttons step. */
export function NumberField({ label, unit, value, min, max, step, integer, disabled, onCommit }: Props) {
  const id = useId();
  /** What is being typed, or null when the field simply shows the value. */
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setDraft(null);
    setError('');
  }

  const commit = (next: number | null) => {
    let reason: string | null = null;
    if (next === null) reason = 'Type a number or a fraction, such as 1/3.';
    else if (next < min - 1e-9 || next > max + 1e-9) reason = `Use a number from ${formatNumber(min)} to ${formatNumber(max)}.`;
    else if (integer && !Number.isInteger(next)) reason = 'Use a whole number.';
    else reason = onCommit(next);
    setError(reason ?? '');
    if (!reason) setDraft(null);
  };
  const apply = () => {
    if (draft === null) return;
    if (draft.trim() === formatNumber(value)) {
      setDraft(null);
      setError('');
    } else commit(parseExpression(draft));
  };
  const nudge = (sign: number) => {
    // Land on tidy steps: from 1/3, one step up is 0.34.
    const next = Math.round((value + sign * step) / step) * step;
    commit(Math.min(max, Math.max(min, Math.round(next * 1e6) / 1e6)));
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label} <span className={ui.note}>{unit}</span>
      </label>
      <div className={styles.stepper}>
        <button type="button" tabIndex={-1} aria-label={`Less: ${label}`} disabled={disabled || value <= min} onClick={() => nudge(-1)}>
          −
        </button>
        <input
          id={id}
          type="text"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={draft ?? formatNumber(value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          data-native-undo={draft === null ? undefined : ''}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={apply}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply();
            else if (e.key === 'Escape') {
              setDraft(null);
              setError('');
            } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              nudge(e.key === 'ArrowUp' ? 1 : -1);
            }
          }}
        />
        <button type="button" tabIndex={-1} aria-label={`More: ${label}`} disabled={disabled || value >= max} onClick={() => nudge(1)}>
          +
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className={ui.error}>
          {error}
        </p>
      )}
    </div>
  );
}
