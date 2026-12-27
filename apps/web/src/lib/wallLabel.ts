import { detectLayout, getLayout, listParts, type FlagDoc } from '@vexillographer/flag-core';
import { capitalized, colorName } from './colors';

const joined = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? ''));

/** The two lines beneath a flag's name, as on a museum label: "Vertical triband, 2:3" and "Blue, yellow and red on screen". */
export function wallLabel(doc: FlagDoc): { layout: string; medium: string } {
  const id = detectLayout(doc);
  const bare = doc.field.type === 'plain' && !doc.overlays.length && !doc.charges.length;
  const layout = id ? getLayout(id).term : bare ? 'Plain field' : 'A mix of layouts';
  const colors = [...new Set(listParts(doc).filter((p) => !p.hidden).map((p) => colorName(p.hex)))];
  return { layout, medium: `${capitalized(joined(colors))} on screen` };
}
