import {
  createFromLayout, detectLayout, getCharge, getLayout, hexToOklab, LAYOUTS, LIMITS, listParts, normalizePalette,
  PALETTE, uniqueLayerId,
  type Charge, type FlagDoc, type Layout, type LayoutId, type Overlay,
} from '@flag-maker/flag-core';

/** The layout picker's sections. Every layout appears exactly once. */
export const LAYOUT_GROUPS: ReadonlyArray<{ name: string; ids: readonly LayoutId[] }> = [
  { name: 'Stripes', ids: ['horizontal-triband', 'vertical-triband', 'bicolor', 'multi-stripe', 'spanish-fess', 'canadian-pale'] },
  { name: 'Crosses', ids: ['nordic-cross', 'centered-cross', 'saltire', 'pall'] },
  { name: 'Diagonals and triangles', ids: ['hoist-triangle', 'diagonal', 'bend', 'diagonal-triband', 'chevron', 'pile', 'per-saltire'] },
  { name: 'Corners and bands', ids: ['canton', 'stripes-canton', 'hoist-band', 'serrated-hoist-band', 'border'] },
  { name: 'Shapes and patterns', ids: ['plain-charge', 'lozenge', 'quartered', 'checky', 'gyronny'] },
];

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
  layout.parts.forEach((part, i) => {
    const spare = ['#FFFFFF', '#111111', '#FCD116', '#CE1126'].find((c) => !chosen.includes(c));
    chosen.push(colors[i] ?? (chosen.includes(part.hex) ? (spare ?? part.hex) : part.hex));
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

/** Turn the current layout another way without losing sizes, colors or symbols. */
export function applyVariant(doc: FlagDoc, variant: string): FlagDoc {
  let { field } = doc;
  if (field.type === 'stripes' && (variant === 'horizontal' || variant === 'vertical')) field = { ...field, orientation: variant };
  if (field.type === 'diagonal' && (variant === 'bend' || variant === 'bend-sinister')) field = { ...field, direction: variant };
  if (field.type === 'gyronny' && (variant === '8' || variant === '16')) field = { ...field, rays: Number(variant) };
  const overlays = doc.overlays.map((o): Overlay => {
    if (o.type === 'bend' && (variant === 'bend' || variant === 'bend-sinister')) return { ...o, direction: variant };
    if (o.type === 'pile' && (variant === 'hoist' || variant === 'fly')) return { ...o, from: variant };
    // The two directions run along different sides, so the reach starts from the layout's own value.
    if (o.type === 'chevron' && (variant === 'hoist' || variant === 'bottom') && o.from !== variant) {
      return { ...o, from: variant, depth: variant === 'bottom' ? 0.75 : 0.55 };
    }
    return o;
  });
  return { ...doc, field, overlays };
}

/** Which of a layout's variants the document shows, if any. */
export function currentVariant(doc: FlagDoc, layout: Layout): string | null {
  const shape = (d: FlagDoc) => JSON.stringify([d.field, d.overlays]);
  return layout.variants.find((v) => shape(applyVariant(doc, v.id)) === shape(doc))?.id ?? null;
}

const pick = <T,>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)]!;

/** A random layout in colors from different families, so that every part can be told apart. */
export function surprise(doc: FlagDoc, random: () => number = Math.random): FlagDoc {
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

const copies = (c: Charge) => (c.arrangement.type === 'single' ? 1 : c.arrangement.count);
export const canAddCharge = (doc: FlagDoc): boolean =>
  doc.charges.length < LIMITS.chargeGroups && doc.charges.reduce((n, c) => n + copies(c), 0) < LIMITS.chargeTotal;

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
