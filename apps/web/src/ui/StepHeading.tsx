import ui from './ui.module.css';

/** "1 Pick a layout": a big numeral and what to do. */
export const StepHeading = ({ id, step, children }: { id: string; step: number; children: string }) => (
  <h2 id={id} className={ui.heading}>
    <span className={ui.numeral}>{step}</span> {children}
  </h2>
);
