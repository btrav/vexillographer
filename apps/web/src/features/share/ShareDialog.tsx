import { checkDesign, checkName, renderShareCard, type FlagDoc } from '@vexillographer/flag-core';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PITCH, SITE_NAME } from '../../config';
import { wallLabel } from '../../lib/wallLabel';
import { cardFontCss, downloadBlob, fileName, shareCardPng } from './exportFlag';
import { shareUrl } from './location';
import { BlockedNotice } from './Notices';
import styles from './share.module.css';

export interface ShareDialogProps {
  doc: FlagDoc;
  onClose: () => void;
  /** The fact line for the share card, e.g. "Very close to Romania and Chad." */
  verdict?: string;
  /** The flag in plain words, for people who cannot see the picture. */
  description?: string;
  /** Suggested joke. The visitor can change or remove it. */
  dryLine?: string;
  /** Withholds the card and the dry line. Checked here when left out. */
  blocked?: boolean;
}

const DRY_LINE_LENGTH = 120;

export function ShareDialog({ doc, onClose, verdict = '', description = '', dryLine = '', blocked }: ShareDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const id = useId();
  const [copied, setCopied] = useState('');
  const [saved, setSaved] = useState('');
  const [withDryLine, setWithDryLine] = useState(dryLine !== '');
  const [dryText, setDryText] = useState(dryLine);
  const [fontCss, setFontCss] = useState('');

  const url = useMemo(() => shareUrl(doc), [doc]);
  const withheld = useMemo(() => blocked ?? checkDesign(doc).blocked, [blocked, doc]);
  const nameOk = checkName(doc.name).ok;
  const dryOk = checkName(dryText).ok;

  // Layout effect: the cleanup must run while the dialog is still in the page, or focus cannot return.
  useLayoutEffect(() => {
    const opener = document.activeElement;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  useEffect(() => {
    if (withheld) return;
    let current = true;
    void cardFontCss().then((css) => current && setFontCss(css));
    return () => {
      current = false;
    };
  }, [withheld]);

  const { layout, medium } = wallLabel(doc);
  const card = {
    siteName: SITE_NAME,
    pitch: PITCH,
    doc,
    name: nameOk ? doc.name : '',
    details: [`${layout}, ${doc.ratio.h}:${doc.ratio.w}`, medium],
    verdict,
    ...(withDryLine && dryOk && dryText.trim() ? { dryLine: dryText } : {}),
  };

  const copy = async () => {
    setCopied('');
    let done = false;
    try {
      await navigator.clipboard.writeText(url);
      done = true;
    } catch {
      linkField.current?.select();
      done = document.execCommand('copy');
    }
    setCopied(done ? 'Link copied.' : 'The link is selected. Copy it with your keyboard or the menu.');
  };

  const download = async () => {
    setSaved('Preparing the picture.');
    try {
      const name = `${fileName(card.name)}-card.png`;
      downloadBlob(await shareCardPng(card), name);
      setSaved(`Saved ${name}.`);
    } catch {
      setSaved('The picture could not be made in this browser.');
    }
  };

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        // Closed by the browser itself. (After a development remount it is already open again.)
        if (!dialog.current?.open) onClose();
      }}
    >
      <div className={styles.dialogHead}>
        <h2 id={`${id}-title`} className={styles.title}>
          Share this flag
        </h2>
        <button type="button" className={styles.quiet} onClick={onClose}>
          Close
        </button>
      </div>

      <section className={styles.section}>
        <label htmlFor={`${id}-link`}>Link</label>
        <div className={styles.row}>
          <input
            ref={linkField}
            id={`${id}-link`}
            className={styles.link}
            readOnly
            value={url}
            aria-describedby={`${id}-about`}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className={styles.primary} onClick={() => void copy()}>
            Copy link
          </button>
        </div>
        <p role="status" className={styles.status}>
          {copied}
        </p>
        <p id={`${id}-about`} className={styles.muted}>
          {url.length} characters. The whole flag is in the link. Nothing is uploaded, and there is no account.
        </p>
      </section>

      <section className={styles.section} aria-labelledby={`${id}-picture`}>
        <h3 id={`${id}-picture`} className={styles.subtitle}>
          Picture
        </h3>
        {withheld ? (
          <BlockedNotice />
        ) : (
          <>
            <img
              className={styles.card}
              src={`data:image/svg+xml,${encodeURIComponent(renderShareCard({ ...card, fontCss }))}`}
              width={1200}
              height={630}
              alt={[card.name || 'Untitled flag', verdict, card.dryLine, description].filter(Boolean).join(' ')}
            />
            {!nameOk && <p>The name is left off the picture. Try a different one.</p>}
            <label className={styles.check}>
              <input type="checkbox" checked={withDryLine} onChange={(e) => setWithDryLine(e.target.checked)} />
              Include a dry line
            </label>
            {withDryLine && (
              <>
                <label htmlFor={`${id}-dry`} className={styles.hidden}>
                  Dry line
                </label>
                <input
                  id={`${id}-dry`}
                  className={styles.text}
                  value={dryText}
                  maxLength={DRY_LINE_LENGTH}
                  placeholder="A short remark about the design"
                  onChange={(e) => setDryText(e.target.value)}
                />
                {!dryOk && <p>This line is left off the picture. Try different words.</p>}
              </>
            )}
            <button type="button" className={styles.secondary} onClick={() => void download()}>
              Download picture
            </button>
            <p role="status" className={styles.status}>
              {saved}
            </p>
          </>
        )}
      </section>
    </dialog>
  );
}
