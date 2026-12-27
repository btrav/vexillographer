import { detectLayout, GLOSSARY, listParts, type FlagDoc } from '@vexillographer/flag-core';
import { LAYOUT_GROUPS } from '../../lib/editing';

export interface Card {
  title: string;
  body: string;
}

/** A term with its glossary definition, and one more sentence that puts it to use. */
const term = (key: 'hoist' | 'fly' | 'field' | 'canton' | 'charge' | 'fimbriation' | 'ratio' | 'tincture', more: string): Card => ({
  title: GLOSSARY[key].term,
  body: `${GLOSSARY[key].definition} ${more}`,
});

/** Draft copy, like the About panel. Each card is shown once, when its subject first comes up. */
export const CARDS = {
  /** The one principle taught above the others. It comes first, and it alone has a button to try it out. */
  recognize: {
    title: 'Can you recognize the flag when it is small and far away?',
    body: 'Flags are mostly seen small, moving and from a distance. Bold shapes and a few clear colors help.',
  },

  // One per section of the layout picker.
  stripes: { title: 'Stripes', body: 'Striped flags are told apart mainly by the order of their colors. Reversing the order can give a different country’s flag.' },
  crosses: { title: 'Crosses', body: 'The name depends on the shape: an upright cross is a cross, one set toward the pole is a Nordic cross, and a diagonal one is a saltire. A pall is a Y on its side.' },
  diagonals: { title: 'Diagonals and triangles', body: 'A slanted line is named for the way it runs. A bend falls from the upper corner by the pole. A bend sinister rises from the lower one.' },
  corners: { title: 'Corners and bands', body: 'The side by the pole stays in view when the wind drops. That makes it a good place for the part that matters most.' },
  shapes: { title: 'Shapes and patterns', body: 'One large shape reads better from far away than many small ones. Small checks and thin wedges blur first.' },

  hoist: term('hoist', 'Here it is always on the left.'),
  fly: term('fly', 'It moves the most and is usually the first part to wear out.'),
  field: term('field', 'Shapes stand out by how much they differ from it.'),
  canton: term('canton', 'It is often called the place of honor.'),
  charge: term('charge', 'One or two are easier to remember than many.'),
  fimbriation: term('fimbriation', 'It keeps two dark colors, or two light ones, from running together.'),
  ratio: term('ratio', 'Changing it here keeps the design and stretches the space around it.'),
  tincture: term('tincture', 'Heralds sort them into metals (white and yellow) and colors (the rest), and avoid putting like on like.'),
} satisfies Record<string, Card>;

export type CardId = keyof typeof CARDS;

const FAMILIES: Readonly<Record<string, CardId>> = {
  Stripes: 'stripes',
  Crosses: 'crosses',
  'Diagonals and triangles': 'diagonals',
  'Corners and bands': 'corners',
  'Shapes and patterns': 'shapes',
};
const familyOf = (doc: FlagDoc): CardId | undefined => {
  const layout = detectLayout(doc);
  const group = layout && LAYOUT_GROUPS.find((g) => g.ids.includes(layout));
  return group ? FAMILIES[group.name] : undefined;
};

interface Moment {
  doc: FlagDoc;
  selectedLayerId: string;
}

const edgings = (doc: FlagDoc) => doc.overlays.filter((o) => o.fimbriation).length;
const colors = (doc: FlagDoc) => listParts(doc).map((p) => p.hex).join();
const design = ({ name: _, ...rest }: FlagDoc) => JSON.stringify(rest);

/** What the last step was about, the most telling subject first. Empty when nothing worth a card happened. */
export function subjectsOf(before: Moment, after: Moment): CardId[] {
  const out: Array<CardId | undefined> = [];
  if (after.doc !== before.doc) {
    if (design(after.doc) === design(before.doc)) return [];
    out.push('recognize');
    if (edgings(after.doc) > edgings(before.doc)) out.push('fimbriation');
    if (detectLayout(after.doc) !== detectLayout(before.doc)) out.push(familyOf(after.doc));
    else if (after.doc.charges.length > before.doc.charges.length) out.push('charge');
    else if (after.doc.ratio.h !== before.doc.ratio.h || after.doc.ratio.w !== before.doc.ratio.w) out.push('ratio');
    else if (colors(after.doc) !== colors(before.doc)) out.push('tincture');
  } else if (after.selectedLayerId !== before.selectedLayerId) {
    const part = listParts(after.doc).find((p) => p.layerId === after.selectedLayerId);
    if (part?.kind === 'fimbriation') out.push('fimbriation');
    else if (part?.kind === 'charge') out.push('charge');
    else if (part?.term.startsWith('Canton')) out.push('canton');
    else if (part?.term === 'Field') out.push('field');
    else if (part && /\bhoist\b/i.test(part.term)) out.push('hoist');
    else if (part && /\bfly\b/i.test(part.term)) out.push('fly');
  }
  return out.filter((id) => id !== undefined);
}
