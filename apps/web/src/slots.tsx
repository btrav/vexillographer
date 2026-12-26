/**
 * Integration slots. Each export is a placeholder for a feature built elsewhere, already rendered
 * (or called) in its final place. To wire a feature in, replace the body here; nothing else changes.
 */
import type { FlagDoc } from '@flag-maker/flag-core';
import { useEditor } from './store';

const Pending = ({ children }: { children: string }) => (
  <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{children}</p>
);

/** Under the flag, in every view. The app supplies the bar around it. */
export function VerdictStrip(_: { doc: FlagDoc; dry: boolean }) {
  return <Pending>The closest real flags will be named here.</Pending>;
}
/** Right column, under the "In words" heading. */
export function InWordsPanel(_: { doc: FlagDoc; selectedLayerId: string; onSelectLayer(layerId: string): void }) {
  return <Pending>A description of the flag will appear here.</Pending>;
}
/** Tab panels, right column. */
export function SimilarPanel(_: { doc: FlagDoc; dry: boolean }) {
  return <Pending>Similar flags will be listed here.</Pending>;
}
export function TipsPanel(_: { doc: FlagDoc; dry: boolean; onApply(doc: FlagDoc): void }) {
  return <Pending>Tips about the design will appear here.</Pending>;
}
export function AboutPanel(_: { doc: FlagDoc }) {
  return <Pending>Notes about this layout will appear here.</Pending>;
}
/** Views, on the mat in place of the flat flag. */
export function MeasurementsView(_: { doc: FlagDoc }) {
  return <Pending>The measurements view is not here yet.</Pending>;
}
export function WavingView(_: { doc: FlagDoc }) {
  return <Pending>The waving view is not here yet.</Pending>;
}
export function NoWindView(_: { doc: FlagDoc; dry: boolean }) {
  return <Pending>The no wind view is not here yet.</Pending>;
}
/** Header buttons. */
export function onShare(_: FlagDoc): void {
  useEditor.getState().setStatus('Sharing is not ready yet.');
}
export function onExport(_: FlagDoc): void {
  useEditor.getState().setStatus('Export is not ready yet.');
}
/** Returns the same document when there is nothing to mix; the app then says so. */
export function mashup(doc: FlagDoc): FlagDoc {
  return doc;
}
