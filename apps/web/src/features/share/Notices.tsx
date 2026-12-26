import styles from './share.module.css';

/** Shown in place of the editor when a share link cannot be read. */
export function BrokenLinkNotice({ onStartNew, reason }: { onStartNew: () => void; reason?: string }) {
  return (
    <section className={styles.notice} aria-labelledby="broken-link-title">
      <h2 id="broken-link-title" className={styles.title}>
        This link does not hold a complete flag
      </h2>
      {reason && <p>{reason}</p>}
      <p>
        The whole flag is written in the link, so a missing piece cannot be recovered. Links often lose their end when they are
        copied by hand or split across two lines. Ask the sender to copy it again with the “Copy link” button.
      </p>
      <button type="button" className={styles.primary} onClick={onStartNew}>
        Start a new flag
      </button>
    </section>
  );
}

/** Shown in place of the editor when the code that reads links did not arrive. The link itself may be fine. */
export function UnreadLinkNotice() {
  return (
    <section className={styles.notice} aria-labelledby="unread-link-title">
      <h2 id="unread-link-title" className={styles.title}>
        This link could not be opened
      </h2>
      <p>Part of this page did not load. Check your connection, then try again. The flag is still in the address.</p>
      <button type="button" className={styles.primary} onClick={() => window.location.reload()}>
        Try again
      </button>
    </section>
  );
}

/** Shown above the editor when someone arrives through a share link. */
export function SharedFlagBanner({ onMakeYourOwn }: { onMakeYourOwn: () => void }) {
  return (
    <aside className={styles.banner} aria-label="Shared flag">
      <p>Someone sent you this flag. Change anything, or make your own.</p>
      <button type="button" className={styles.secondary} onClick={onMakeYourOwn}>
        Make your own
      </button>
    </aside>
  );
}

/** Shown where a share card or dry line would be. Deliberately does not say what was matched. */
export function BlockedNotice() {
  return (
    <p className={styles.blocked} role="note">
      There is no share picture for this design. You can keep editing, and the picture returns when the design changes.
    </p>
  );
}
