import { ExportMenu } from '../features/share';
import { openingFlag, useDry, useEditor } from '../store';
import styles from './Header.module.css';
import { Masthead } from './Masthead';
import ui from './ui.module.css';

export function Header() {
  const { doc, dry, setDialog, setDry, surprise, surprising } = useEditor();
  return (
    <Masthead aside={<StatusStrip />}>
      <div className={styles.actions}>
        <button type="button" className={`${ui.quiet} ${styles.invite}`} aria-busy={surprising} onClick={surprise}>Surprise me</button>
        <button type="button" className={ui.quiet} aria-haspopup="dialog" onClick={() => setDialog('mashup')}>Mashup</button>
        <button
          type="button"
          className={ui.quiet}
          title={dry ? 'Facts with a dry remark. Switch to facts only.' : 'Facts only. Switch to facts with a dry remark.'}
          onClick={() => setDry(!dry)}
        >
          Voice: {dry ? 'Dry' : 'Plain'}
        </button>
        <button type="button" className={ui.quiet} aria-haspopup="dialog" onClick={() => setDialog('share')}>Share</button>
        <ExportMenu doc={doc} />
      </div>
    </Masthead>
  );
}

const OPENING = openingFlag();
const START = 'Click a part of the flag, choose a color, and see which real flags it resembles.';
const TAKEN = ['This flag is already taken.', 'Twice.', 'Click a stripe, change one color, and see who it resembles next.'] as const;

/** Status messages, or the start prompt. The first prompt is only true of the flag the tool opens with. */
function StatusStrip() {
  const { doc, status } = useEditor();
  const dry = useDry();
  const design = (d: typeof doc) => JSON.stringify([d.palette, d.field, d.overlays, d.charges]);
  const taken = design(doc) === design(OPENING);
  const [news, more] = status
    ? [status.fact, dry && status.dryLine]
    : taken
      ? [dry ? `${TAKEN[0]} ${TAKEN[1]}` : TAKEN[0], TAKEN[2]]
      : ['', START];
  return (
    <p id="status" role="status" className={styles.strip}>
      {news && <b>{news}</b>}
      {news && more && ' '}
      {more}
    </p>
  );
}
