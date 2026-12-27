import type { ReactNode } from 'react';
import { PITCH, SITE_NAME } from '../config';
import styles from './Masthead.module.css';

/** The site's name over a heavy rule, and the pitch beneath it. privacy.html draws the same in plain HTML. */
export function Masthead({ children, aside }: { children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={styles.mast}>
        <p className={styles.name}>{SITE_NAME}</p>
        {children}
      </div>
      <div className={styles.dek}>
        <h1 className={styles.pitch}>{PITCH}</h1>
        {aside}
      </div>
    </header>
  );
}
