import {
  checkCharges, checkDesign, createFromLayout, detectLayout, getCharge, getLayout, hexToOklab, LAYOUTS, listParts, normalizePalette,
  PALETTE, uniqueLayerId,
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
 * or take a color not in use yet when the default already is.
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
    const spare = ['#FFFFFF', '#111111', '#FCD116', '#CE1126'].find((c) => !chosen.includes(c));
    chosen.push(queue.shift() ?? (chosen.includes(part.hex) ? (spare ?? part.hex) : part.hex));
  }
  const taken = layout.parts.flatMap((p, i) => (p.kind === 'fimbriation' ? [] : [chosen[i]!]));
  layout.parts.forEach((part, i) => {
    // An edging the color of a shape beside it would not show.
    if (part.kind === 'fimbriation' && taken.includes(part.hex)) chosen[i] = EDGINGS.find((c) => !taken.includes(c)) ?? part.hex;
  });
  const next = layout.create(chosen, { ratio: doc.ratio, name: doc.name });
  return addedCharges(doc).reduce((d, c) => {
    const hexes = c.colors.map((ref) => doc.palette[ref]!);
    return insertCharge(d, { ...c, id: uniqueLayerId(d, c.id) }, hexes);
  }, next);
}

function insertCharge(doc: FlagDoc, charge: Charge, hexes: string[]): FlagDoc {
  return normalizePalette({
    ...doc,
    palette: [...doc.palette, ...hexes],
    charges: [...doc.charges, { ...charge, colors: hexes.map((_, i) => doc.palette.length + i) }],
  });
}

const pick = <T,>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)]!;

/** A random layout in colors from different families, so that every part can be told apart. */
export function surprise(doc: FlagDoc, random: () => number = Math.random): FlagDoc {
  let next = randomFlag(doc, random);
  // Chance should never hand anyone a design the tool would not make a picture of.
  for (let i = 0; i < 10 && checkDesign(next).blocked; i++) next = randomFlag(doc, random);
  return next;
}

function randomFlag(doc: FlagDoc, random: () => number): FlagDoc {
  const layout = pick(LAYOUTS, random);
  const pool = [...PALETTE];
  const colors = layout.parts.map(() => {
    const swatch = pick(pool, random);
    for (let i = pool.length - 1; i >= 0; i--) if (pool[i]!.family === swatch.family) pool.splice(i, 1);
    return swatch.hex;
  });
  const variant = layout.variants.length ? pick(layout.variants, random).id : undefined;
  return layout.create(colors, { ratio: doc.ratio, name: doc.name, ...(variant ? { variant } : {}) });
}

/** The everyday color that stands out most from everything in `hexes`. */
function contrasting(hexes: readonly string[]): string {
  const used = hexes.map(hexToOklab);
  const distance = (hex: string) => {
    const a = hexToOklab(hex);
    return Math.min(...used.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])));
  };
  const options = ['#FFFFFF', '#FCD116', '#CE1126', '#111111', '#0039A6'];
  return options.reduce((best, hex) => (distance(hex) > distance(best) + 1e-6 ? hex : best));
}

export const canAddCharge = (doc: FlagDoc): boolean => {
  const { symbolsLeft, groupsLeft } = checkCharges(doc);
  return symbolsLeft > 0 && groupsLeft > 0;
};

/** Put a symbol in the center. Returns the new document and the id of the symbol. */
export function addCharge(doc: FlagDoc, charge: string): { doc: FlagDoc; id: string } {
  const id = uniqueLayerId(doc, charge);
  const added: Charge = { id, charge, x: 0.5, y: 0.5, size: 0.3, rotation: 0, arrangement: { type: 'single' }, colors: [0] };
  return { doc: insertCharge(doc, added, [contrasting(doc.palette)]), id };
}

/** Paint the slots of a symbol separately, or all in one color. */
export function splitCharge(doc: FlagDoc, id: string, split: boolean): FlagDoc {
  const charge = findCharge(doc, id);
  if (!charge || getCharge(charge.charge)!.slots.length < 2) return doc;
  const first = doc.palette[charge.colors[0]!]!;
  const hexes = split ? [first, contrasting([first])] : [first];
  const base = doc.palette.length;
  return normalizePalette({
    ...doc,
    palette: [...doc.palette, ...hexes],
    charges: doc.charges.map((c) => (c === charge ? { ...c, colors: hexes.map((_, i) => base + i) } : c)),
  });
}

/** White, unless the part or its background is already white. */
export function defaultEdging(doc: FlagDoc, overlayId: string): string {
  const overlay = findOverlay(doc, overlayId);
  const near = [overlay?.color, ...doc.field.colors].map((ref) => (ref === undefined ? '' : doc.palette[ref]));
  return ['#FFFFFF', '#111111', '#FCD116', '#CE1126'].find((hex) => !near.includes(hex)) ?? '#FFFFFF';
}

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
