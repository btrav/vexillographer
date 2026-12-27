import { FIXTURES, mashup, type FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FlagPicture } from './FlagPicture';
import styles from './MashupDialog.module.css';
import type { MashupSources } from './mashupStatus';
import shared from './views.module.css';

export interface MashupCandidate {
  id: string;
  name: string;
  doc: FlagDoc;
  /** Never offered. */
  excludeFromMashup?: boolean;
}

export interface MashupDialogProps {
  /** The user's own design. */
  doc: FlagDoc;
  /** Flags to choose from. Defaults to the core fixtures. */
  candidates?: readonly MashupCandidate[];
  /** `sources` names the flags used; pass it to `mashupStatus` for the status line. */
  onPick: (doc: FlagDoc, sources: MashupSources) => void;
  onClose: () => void;
}

const OWN = 'own-design:';
/** Reference names carry their article for use in a sentence: "the Netherlands". */
const listed = (name: string) => name.replace(/^the /, '');

/** Render it to open it; it closes itself through `onClose`. */
export function MashupDialog({ doc, candidates = FIXTURES, onPick, onClose }: MashupDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const offered = useMemo(
    () => candidates.filter((c) => !c.excludeFromMashup).sort((a, b) => listed(a.name).localeCompare(listed(b.name), 'en')),
    [candidates],
  );
  const [layoutFrom, setLayoutFrom] = useState(OWN);
  const [colorsFrom, setColorsFrom] = useState(() => pickOther(offered, OWN));

  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
  }, []);

  const find = (key: string) => offered.find((c) => c.id === key);
  const layout = find(layoutFrom);
  const colors = find(colorsFrom);
  const layoutDoc = layout?.doc ?? doc;
  const colorDoc = colors?.doc ?? doc;
  const same = layout === colors;
  const result = useMemo(
    () => (same ? layoutDoc : { ...mashup(layoutDoc, colorDoc), name: doc.name }),
    [same, layoutDoc, colorDoc, doc.name],
  );
  const own = 'your design';
  const summary = same
    ? 'Choose two different flags to mix them.'
    : `The layout of ${layout?.name ?? own} in the colors of ${colors?.name ?? own}.`;

  const source = (label: string, value: string, change: (key: string) => void, picture: FlagDoc) => (
    <div className={styles.source}>
      <label htmlFor={`${id}-${label}`}>{label}</label>
      <select id={`${id}-${label}`} className={styles.select} value={value} onChange={(e) => change(e.target.value)}>
        <option value={OWN}>Your design</option>
        {offered.map((c) => (
          <option key={c.id} value={c.id}>
            {listed(c.name)}
          </option>
        ))}
      </select>
      <FlagPicture doc={picture} className={styles.small} />
    </div>
  );

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id={`${id}-title`}>Mashup</h2>
      <p className={shared.note}>Take the layout of one flag and the colors of another.</p>
      <div className={styles.sources}>
        {source('Layout from', layoutFrom, setLayoutFrom, layoutDoc)}
        {source('Colors from', colorsFrom, setColorsFrom, colorDoc)}
      </div>
      <FlagPicture doc={result} className={styles.result} />
      <p className={shared.note} aria-live="polite">
        {summary}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={shared.button}
          disabled={offered.length === 0}
          onClick={() => setColorsFrom(pickOther(offered, layoutFrom, colorsFrom))}
        >
          Try other colors
        </button>
        <span className={styles.spacer} />
        <button type="button" className={shared.button} onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={`${shared.button} ${shared.primary}`}
          disabled={same}
          onClick={() =>
            onPick(result, {
              ...(layout ? { layoutFrom: layout.name } : {}),
              ...(colors ? { colorsFrom: colors.name } : {}),
            })
          }
        >
          Use this flag
        </button>
      </div>
    </dialog>
  );
}

/** A random flag that is none of `not`, or the user's own design when there is no other. */
function pickOther(offered: readonly MashupCandidate[], ...not: string[]): string {
  const others = offered.filter((c) => !not.includes(c.id));
  return others[Math.floor(Math.random() * others.length)]?.id ?? OWN;
}
