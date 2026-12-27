import {
  arrangeColors, checkCharges, checkDesign, createFromLayout, detectLayout, edgingColor, getCharge, getLayout, listParts, normalizePalette,
  randomFlag, setFimbriation, setLayerColor, standOut, tinctureClashes, uniqueLayerId,
  type Charge, type FlagDoc, type LayoutId,
} from '@vexillographer/flag-core';

/** Families of layouts. Every layout appears exactly once. */
export const LAYOUT_GROUPS: ReadonlyArray<{ name: string; ids: readonly LayoutId[] }> = [
  { name: 'Stripes', ids: ['horizontal-triband', 'vertical-triband', 'bicolor', 'multi-stripe', 'spanish-fess', 'canadian-pale', 'fimbriated-triband', 'wavy-stripes'] },
  { name: 'Crosses', ids: ['nordic-cross', 'centered-cross', 'saltire', 'pall', 'cross-quarters', 'cross-saltire', 'saltire-per-saltire'] },
  { name: 'Diagonals and triangles', ids: [
    'hoist-triangle', 'hoist-triangle-stripes', 'hoist-trapezoid', 'pile', 'pile-bicolor', 'diagonal', 'bend', 'diagonal-triband',
    'chevron', 'per-saltire', 'corner-rays',
  ] },
  { name: 'Corners and bands', ids: ['canton', 'bicolor-canton', 'stripes-canton', 'hoist-band', 'hoist-band-stripes', 'serrated-hoist-band', 'border'] },
  { name: 'Shapes and patterns', ids: ['plain-charge', 'disc', 'lozenge', 'quartered', 'checky', 'gyronny'] },
];

/** The best-known layouts, always on show in the picker. */
export const BASIC_LAYOUTS: readonly LayoutId[] = [
  'horizontal-triband', 'vertical-triband', 'bicolor', 'multi-stripe', 'nordic-cross', 'centered-cross', 'saltire', 'pall',
  'canton', 'hoist-triangle', 'disc', 'plain-charge',
];
/** The rest, by family, behind "More layouts". */
export const ADVANCED_GROUPS = LAYOUT_GROUPS.map((g) => ({ ...g, ids: g.ids.filter((id) => !BASIC_LAYOUTS.includes(id)) }));
export const ADVANCED_COUNT = ADVANCED_GROUPS.reduce((n, g) => n + g.ids.length, 0);

/** Colors for parts that have none yet. */
const SPARE = ['#FFFFFF', '#111111', '#FCD116', '#CE1126', '#0039A6'];
const EDGINGS = ['#FFFFFF', '#FCD116', '#111111', '#CE1126'];

/** The overlay or charge a layer id belongs to: "saltire.fimbriation" gives "saltire". Field ids stay whole. */
export const ownerId = (layerId: string): string => (layerId.startsWith('field.') ? layerId : layerId.split('.')[0]!);
export const findOverlay = (doc: FlagDoc, layerId: string) => doc.overlays.find((o) => o.id === ownerId(layerId));
export const findCharge = (doc: FlagDoc, layerId: string) => doc.charges.find((c) => c.id === ownerId(layerId));

/** Colors of the parts a layout consists of, in order, without edging or added symbols. */
export function layoutColors(doc: FlagDoc): string[] {
  const added = new Set(addedCharges(doc).map((c) => c.id));
  return listParts(doc)
    .filter((p) => p.kind !== 'fimbriation' && !added.has(ownerId(p.layerId)))
    .map((p) => p.hex);
}

/** Symbols the person added, as opposed to the ones that came with the layout. */
function addedCharges(doc: FlagDoc): Charge[] {
  const id = detectLayout(doc);
  const own = new Set(id ? createFromLayout(id).charges.map((c) => c.id) : []);
  return doc.charges.filter((c) => !own.has(c.id));
}

/**
 * Change the layout and keep the name, ratio, added symbols and as many colors as fit.
 * Colors go to the new parts in order. Parts beyond `colors` keep the layout's default,
 * or take a color not in use yet when the default already is. When that puts light beside light or dark beside
 * dark, the same colors go in another order, if one exists that avoids it. Which colors they are never changes.
 */
export function switchLayout(doc: FlagDoc, id: LayoutId, colors: readonly string[] = layoutColors(doc)): FlagDoc {
  const layout = getLayout(id);
  const chosen: string[] = [];
  const queue = [...colors];
  for (const part of layout.parts) {
    // Edging keeps its own color for now: carried colors go to the parts people think of as the design.
    if (part.kind === 'fimbriation') {
      chosen.push(part.hex);
      continue;
    }
    const spare = SPARE.find((c) => !chosen.includes(c));
    chosen.push(queue.shift() ?? (chosen.includes(part.hex) ? (spare ?? part.hex) : part.hex));
  }
  const taken = layout.parts.flatMap((p, i) => (p.kind === 'fimbriation' ? [] : [chosen[i]!]));
  layout.parts.forEach((part, i) => {
    // An edging the color of a shape beside it would not show.
    if (part.kind === 'fimbriation' && taken.includes(part.hex)) chosen[i] = EDGINGS.find((c) => !taken.includes(c)) ?? part.hex;
  });
  const next = layout.create(chosen, { ratio: doc.ratio, name: doc.name });
  const added = addedCharges(doc);
  const withAdded = (flag: FlagDoc) =>
    added.reduce((d, c) => insertCharge(d, { ...c, id: uniqueLayerId(d, c.id) }, c.colors.map((ref) => doc.palette[ref]!)), flag);
  const full = withAdded(next);
  if (!tinctureClashes(full).length) return full;

  // The layouts that need an edging to alternate come with one, but only if that settles the matter.
  const { edging } = layout;
  const flags = edging ? [next, setFimbriation(next, edging.overlayId, edging)] : [next];
  const slots = layout.parts.filter((p) => p.kind !== 'fimbriation').map((p) => p.layerId);
  const arrange = (flag: FlagDoc) => {
    const edges = listParts(flag).filter((p) => p.kind === 'fimbriation');
    const room = [...new Set([...EDGINGS, ...taken])];
    return arrangeColors(flag, {
      slots,
      colors: colors.slice(0, slots.length),
      spare: SPARE,
      edging: new Map(edges.map((p) => [p.layerId, [p.hex, ...room]])),
    });
  };
  // Added symbols keep their colors. If they stand in the way, the layout still comes first.
  for (const flag of flags) {
    const done = arrange(withAdded(flag));
    if (done) return done;
  }
  for (const flag of added.length ? flags : []) {
    const done = arrange(flag);
    if (done) return withAdded(done);
  }
  return full;
}

function insertCharge(doc: FlagDoc, charge: Charge, hexes: string[]): FlagDoc {
  return normalizePalette({
    ...doc,
    palette: [...doc.palette, ...hexes],
    charges: [...doc.charges, { ...charge, colors: hexes.map((_, i) => doc.palette.length + i) }],
  });
}

/**
 * A random flag with light next to dark throughout, mostly dark, and no twin of a real flag as far as `isTwin` can tell.
 * The ratio and the name stay.
 */
export const surprise = (doc: FlagDoc, isTwin: (doc: FlagDoc) => boolean, random: () => number = Math.random): FlagDoc =>
  // Chance should never hand anyone a design the tool would not make a picture of, either.
  randomFlag(random, { ratio: doc.ratio, name: doc.name, taken: (flag) => isTwin(flag) || checkDesign(flag).blocked });

export const canAddCharge = (doc: FlagDoc): boolean => {
  const { symbolsLeft, groupsLeft } = checkCharges(doc);
  return symbolsLeft > 0 && groupsLeft > 0;
};

/** Put a symbol in the center, light on dark or dark on light. Returns the new document and the id of the symbol. */
export function addCharge(doc: FlagDoc, charge: string): { doc: FlagDoc; id: string } {
  const id = uniqueLayerId(doc, charge);
  const added: Charge = { id, charge, x: 0.5, y: 0.5, size: 0.3, rotation: 0, arrangement: { type: 'single' }, colors: [0] };
  const next = insertCharge(doc, added, ['#FFFFFF']);
  return { doc: setLayerColor(next, id, standOut(next, id, doc.palette)), id };
}

/** Paint the slots of a symbol separately, or all in one color. */
export function splitCharge(doc: FlagDoc, id: string, split: boolean): FlagDoc {
  const charge = findCharge(doc, id);
  if (!charge || getCharge(charge.charge)!.slots.length < 2) return doc;
  const first = doc.palette[charge.colors[0]!]!;
  const hexes = split ? [first, first] : [first];
  const base = doc.palette.length;
  const next = normalizePalette({
    ...doc,
    palette: [...doc.palette, ...hexes],
    charges: doc.charges.map((c) => (c === charge ? { ...c, colors: hexes.map((_, i) => base + i) } : c)),
  });
  const second = `${charge.id}.1`;
  const options = ['#FFFFFF', '#FCD116', '#111111', '#CE1126', '#0039A6'].filter((hex) => hex !== first.toUpperCase());
  return split ? setLayerColor(next, second, standOut(next, second, [first], options)) : next;
}

/** The edging offered for an overlay: light around dark, dark around light, and unlike what lies beyond it. */
export const defaultEdging = (doc: FlagDoc, overlayId: string): string => edgingColor(doc, [ownerId(overlayId)]);

/** Remove an overlay (with anything drawn inside it) or a symbol. */
export function removeLayer(doc: FlagDoc, layerId: string): FlagDoc {
  const id = ownerId(layerId);
  return normalizePalette({
    ...doc,
    overlays: doc.overlays.filter((o) => o.id !== id && !(o.type !== 'canton' && o.region === id)),
    charges: doc.charges.filter((c) => c.id !== id),
  });
}

/** Move a layer one step back (-1) or forward (1) among its kind. Null when it cannot go there. */
export function moveLayer(doc: FlagDoc, layerId: string, by: -1 | 1): FlagDoc | null {
  const id = ownerId(layerId);
  const swap = <T extends { id: string }>(items: readonly T[]): T[] | null => {
    const from = items.findIndex((x) => x.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= items.length) return null;
    const next = [...items];
    [next[from], next[to]] = [next[to]!, next[from]!];
    return next;
  };
  const charges = swap(doc.charges);
  if (charges) return { ...doc, charges };
  const overlays = swap(doc.overlays);
  if (!overlays) return null;
  // A canton has to stay beneath whatever is drawn inside it.
  const misplaced = overlays.some(
    (o, i) => o.type !== 'canton' && o.region !== undefined && !overlays.slice(0, i).some((c) => c.id === o.region),
  );
  return misplaced ? null : { ...doc, overlays };
}
