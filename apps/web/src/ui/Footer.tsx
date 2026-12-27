import { REFERENCE_COUNT } from '@vexillographer/flag-core';
import { feedbackLink } from '../config';
import { useLearn } from '../features/learn';
import styles from './Footer.module.css';

export function Footer() {
  const { off, setOff } = useLearn();
  return (
    <footer className={styles.footer}>
      <p>
        The {REFERENCE_COUNT} flags of countries, regions and cities used for comparison were drawn mostly from memory and have not been checked yet. Colors and
        proportions are approximate.
      </p>
      <nav aria-label="About this site" className={styles.links}>
        <a href="privacy.html">Privacy</a>
        <a href={feedbackLink('an error')}>Report an error</a>
        {off && (
          <button type="button" onClick={() => setOff(false)}>
            Show short notes on flag terms
          </button>
        )}
      </nav>
    </footer>
  );
}
