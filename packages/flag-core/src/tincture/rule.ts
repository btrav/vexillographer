import { setFimbriation, withoutHidden } from '../edit';
import { coverage } from '../heraldry/coverage';
import { looksSame, luminanceRatio, tinctureOf } from '../heraldry/tinctures';
import { touchingParts } from '../mashup/touching';
import { getSwatch, hexToOklab } from '../palette';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';

/** Two parts that share a visible edge although both are light or both dark. */
export interface TinctureClash {
  layerIds: [string, string];
  /** In the same order, #RRGGBB. */
  colors: [string, string];
  /** True for light beside light, false for dark beside dark. */
  light: boolean;
}

/** Cells of the coverage grid (100 to the height of the flag). Less than this is a corner or a tip, not an edge. */
const MIN_EDGE = 5;
/** Field parts meet along whole sides, so a little more is asked of them: the tip of a pile leaves a gap. */
const MIN_FIELD_EDGE = 8;
/** A small part can touch with fewer cells, if they make up this much of its outline. */
const MIN_SHARE = 0.08;

const EDGING = '.fimbriation';
export const isEdging = (id: string): boolean => id.endsWith(EDGING);
/** The overlay an edging belongs to; any other id stays as it is. */
const ownerOf = (id: string): string => (isEdging(id) ? id.slice(0, -EDGING.length) : id);
export const isLight = (hex: string): boolean => tinctureOf(hex).light;

const cache = new WeakMap<FlagDoc, Array<[string, string]>>();

/**
 * Pairs of layer ids that share an edge you can see. Stricter than `touchingParts`, which also reports parts that
 * meet only underneath a third: the quarters under a wide cross do not touch, and neither do corners.
 */
export function tincturePairs(input: FlagDoc): ReadonlyArray<[string, string]> {
  const doc = withoutHidden(input);
  const known = cache.get(doc);
  if (known) return known;
  const cov = coverage(doc);
  const ids = new Set(cov.ids);
  const outline = (id: string) => cov.ids.reduce((sum, other) => sum + cov.contact(id, other), 0);
  const field = (id: string) => id.startsWith('field.');
  const pairs = touchingParts(doc).filter(([a, b]) => {
    if (ownerOf(a) === ownerOf(b) && a !== b && (isEdging(a) || isEdging(b))) return true;
    if (field(a) && field(b)) return cov.contact(a, b) >= MIN_FIELD_EDGE;
    // An edging can be too thin for the grid. What lies beyond it then meets the overlay itself.
    const sides = (id: string) => (isEdging(id) && ids.has(ownerOf(id)) ? [id, ownerOf(id)] : [id]);
    const reach = sides(a).reduce((sum, p) => sum + sides(b).reduce((s, q) => s + cov.contact(p, q), 0), 0);
    if (reach >= MIN_EDGE) return true;
    const size = Math.min(outline(a), outline(b));
    return size === 0 ? !cov.painted(a) || !cov.painted(b) : reach / size >= MIN_SHARE;
  });
  cache.set(doc, pairs);
  return pairs;
}

/**
 * An edging in the very color of the part beyond it draws no line there: the two read as one, and the overlay
 * itself meets that color. So a blue triangle on white and red may have a white edging, as many flags do.
 */
export const canMerge = (a: string, b: string, doc: FlagDoc): boolean => {
  const charge = (id: string) => doc.charges.some((c) => c.id === ownerOf(id).split('.')[0]);
  return (isEdging(a) || isEdging(b)) && ownerOf(a) !== ownerOf(b) && !charge(a) && !charge(b);
};

/**
 * How much of the finished flag shows each part, 0 to 1, by layer id. Measured on a grid of 100 cells to the height of the
 * flag, the same one that finds the edges, so it costs nothing once those are known.
 */
export function partAreas(input: FlagDoc): Map<string, number> {
  const cov = coverage(withoutHidden(input));
  return new Map(cov.ids.map((id) => [id, cov.area(id)]));
}

/** How much of the flag is in light colors, 0 to 1. */
export function lightShare(input: FlagDoc): number {
  const doc = withoutHidden(input);
  const hexes = hexesOf(doc);
  return [...partAreas(doc)].reduce((sum, [id, area]) => sum + (isLight(hexes.get(id)!) ? area : 0), 0);
}

const breaks = (doc: FlagDoc, [a, b]: readonly [string, string], p: string, q: string) =>
  isLight(p) === isLight(q) && !(looksSame(p, q) && canMerge(a, b, doc));

const hexesOf = (doc: FlagDoc) => new Map(listParts(doc).map((p) => [p.layerId, p.hex]));

/** Every touching pair that breaks the rule of tincture. Parts of the same color break it too. */
export function tinctureClashes(input: FlagDoc): TinctureClash[] {
  const doc = withoutHidden(input);
  return clashesIn(doc, hexesOf(doc));
}

/** The same for a flag repainted in other colors, without measuring its parts again. */
export function clashesIn(doc: FlagDoc, hexes: ReadonlyMap<string, string>): TinctureClash[] {
  return tincturePairs(doc).flatMap(([a, b]): TinctureClash[] => {
    const colors: [string, string] = [hexes.get(a)!, hexes.get(b)!];
    return breaks(doc, [a, b], ...colors) ? [{ layerIds: [a, b], colors, light: isLight(colors[0]) }] : [];
  });
}

/** Tells for any color whether one part, painted in it, would be light next to dark on every side. */
export function tinctureCheck(input: FlagDoc, layerId: string): (hex: string) => boolean {
  const doc = withoutHidden(input);
  const parts = hexesOf(doc);
  const pairs = tincturePairs(doc).filter((p) => p.includes(layerId));
  return (hex) =>
    pairs.length > 0 && pairs.every(([a, b]) => !breaks(doc, [a, b], a === layerId ? hex : parts.get(a)!, b === layerId ? hex : parts.get(b)!));
}

const EVERYDAY = (['white', 'yellow', 'black', 'red', 'blue'] as const).map((id) => getSwatch(id).hex);

/** The best edging for one or more overlays: light around dark, dark around light, and unlike whatever lies beyond. */
export function edgingColor(input: FlagDoc, overlayIds: readonly string[]): string {
  const doc = withoutHidden(input);
  const hexes = hexesOf(doc);
  const inside = overlayIds.flatMap((id) => hexes.get(id) ?? []);
  if (!inside.length) return EVERYDAY[0]!;
  const light = isLight(inside[0]!);
  // White first, then the lights of the flag; or the darks of the flag, the darkest first, then black.
  const own = doc.palette.filter((hex) => isLight(hex) !== light);
  own.sort((a, b) => luminanceRatio(b, '#FFFFFF') - luminanceRatio(a, '#FFFFFF'));
  const everyday = EVERYDAY.filter((hex) => isLight(hex) !== light);
  const options = [...new Set(light ? [...own, ...everyday] : ['#FFFFFF', ...own, ...everyday])];
  const edged = overlayIds.reduce((d, id) => setFimbriation(d, id, { hex: EVERYDAY[0]! }), doc);
  const cost = (hex: string) => {
    const colors = new Map([...hexes, ...overlayIds.map((id) => [id + EDGING, hex] as const)]);
    const near = clashesIn(edged, colors).filter((c) => c.layerIds.some((id) => overlayIds.includes(ownerOf(id))));
    return near.length * 10 + (inside.some((c) => luminanceRatio(c, hex) < 3) ? 1 : 0);
  };
  return options.map((hex) => ({ hex, cost: cost(hex) })).reduce((best, o) => (o.cost < best.cost ? o : best)).hex;
}

/** The option that breaks the rule least for one part, and among equals stands out most from `unlike`. */
export function standOut(doc: FlagDoc, layerId: string, unlike: readonly string[], options: readonly string[] = EVERYDAY): string {
  const used = unlike.map(hexToOklab);
  const distance = (hex: string) => {
    const a = hexToOklab(hex);
    return Math.min(...used.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])));
  };
  const flag = withoutHidden(doc);
  const cov = coverage(flag);
  const hexes = hexesOf(flag);
  const clash = (hex: string) =>
    clashesIn(flag, new Map(hexes).set(layerId, hex))
      .filter((c) => c.layerIds.includes(layerId))
      .reduce((sum, { layerIds: [a, b] }) => sum + 1 + cov.contact(a, b), 0);
  const scored = options.map((hex) => ({ hex, clash: clash(hex), distance: distance(hex) }));
  return scored.reduce((best, o) => (o.clash < best.clash || (o.clash === best.clash && o.distance > best.distance + 1e-6) ? o : best)).hex;
}
