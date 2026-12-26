import { useEffect } from 'react';
import { useEditor } from '../../store';
import ui from '../../ui/ui.module.css';
import { CARDS } from './cards';
import { useLearn } from './learn';
import styles from './LearnCard.module.css';
import { watchSubjects } from './watchSubjects';

/** One short note at a time, beside the work and never over it on a wide screen. Takes no focus. */
export function LearnCard() {
  const { card, dismiss, setOff } = useLearn();
  const setView = useEditor((s) => s.setView);
  useEffect(watchSubjects, []);
  if (!card) return null;
  const { title, body } = CARDS[card];
  const leave = (then: () => void) => () => {
    then();
    document.getElementById('flag')?.focus({ preventScroll: true });
  };
  return (
    <aside className={styles.card} aria-label="Note" data-card={card}>
      <h2 className={styles.title}>{title}</h2>
      <p>{body}</p>
      <div className={styles.actions}>
        {card === 'recognize' && (
          <button type="button" className={ui.button} onClick={() => setView('no-wind')}>See it small</button>
        )}
        <button type="button" className={ui.button} onClick={leave(dismiss)}>Got it</button>
        <button type="button" className={styles.quiet} onClick={leave(() => setOff(true))}>Don’t show tips like this</button>
      </div>
    </aside>
  );
}
