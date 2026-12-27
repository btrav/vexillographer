import type { FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './share.module.css';

const HEIGHTS = [
  [600, 'Small'],
  [1200, 'Medium'],
  [2400, 'Large'],
] as const;

const FAILED = 'That did not work. Try a smaller size, or SVG.';

/** The code that makes the files comes when the menu is opened. */
const load = () => import('./exportFlag');
type Tools = Awaited<ReturnType<typeof load>>;

/** The Export button and its list of formats. */
export function ExportMenu({ doc }: { doc: FlagDoc }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const save = async (make: (tools: Tools) => Blob | Promise<Blob>, extension: string) => {
    setFailed(false);
    setStatus('Preparing the file.');
    try {
      const tools = await load();
      const name = `${tools.fileName(doc.name)}.${extension}`;
      tools.downloadBlob(await make(tools), name);
      setStatus(`Saved ${name}.`);
      if (root.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div
      ref={root}
      className={styles.menu}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.primary}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          setStatus('');
          setFailed(false);
          setOpen(!open);
          load().catch(() => {});
        }}
      >
        Export
      </button>
      {open && (
        <div id={panelId} className={styles.menuPanel}>
          <ul className={styles.menuList}>
            <li>
              <button
                type="button"
                className={styles.menuItem}
                onClick={() => void save(({ exportSvg }) => new Blob([exportSvg(doc)], { type: 'image/svg+xml' }), 'svg')}
              >
                <span>SVG</span>
                <span className={styles.muted}>Sharp at any size</span>
              </button>
            </li>
            {HEIGHTS.map(([height, label]) => (
              <li key={height}>
                <button type="button" className={styles.menuItem} onClick={() => void save(({ exportPng }) => exportPng(doc, { height }), 'png')}>
                  <span>PNG, {label.toLowerCase()}</span>
                  <span className={styles.muted}>
                    {Math.round((height * doc.ratio.w) / doc.ratio.h)} × {height} px
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {failed && <p className={styles.menuError}>{FAILED}</p>}
        </div>
      )}
      <p role="status" className={styles.hidden}>
        {failed ? FAILED : status}
      </p>
    </div>
  );
}
