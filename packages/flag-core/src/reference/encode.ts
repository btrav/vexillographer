import type { Arrangement, Charge, DiagonalDirection, Field, FlagDoc, Overlay } from '../schema';
import { CURRENT_VERSION } from '../limits';
import type { ReferenceFlag } from './types';

/**
 * A small notation for writing flags by hand. Colors are hex strings here; `flag` collects them
 * into the document's palette. Units are those of the flag document (see the package README).
 */

type Recolor<T> = T extends { color: number }
  ? Omit<T, 'color' | 'fimbriation'> & { color: string; fimbriation?: { color: string; width: number } }
  : never;
type OverlaySpec = Recolor<Overlay>;
type Unnamed<T> = T extends { id: string } ? Omit<T, 'id'> & { id?: string } : never;
export type OverlayInput = Unnamed<OverlaySpec>;
export type ChargeInput = Omit<Charge, 'id' | 'colors'> & { id?: string; colors: string[] };
type Hexes<T> = T extends { colors: readonly number[] } ? Omit<T, 'colors'> & { colors: string[] } : never;
export type FieldInput = Hexes<Field>;

/**
 * Charge ids that start with this stand for a piece of the ground (a corner, a half disc), not for a
 * symbol. The comparison skips them when it counts symbols.
 */
export const GROUND_PREFIX = 'part-';

export interface Extra {
  /** What is missing or only roughly drawn. Its presence marks the flag as simplified. */
  note?: string;
  versionNote?: string;
  excludeFromMashup?: boolean;
}

const capitalized = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function flag(
  id: string,
  name: string,
  [h, w]: readonly [h: number, w: number],
  field: FieldInput,
  parts: ReadonlyArray<OverlayInput | ChargeInput | ReadonlyArray<OverlayInput | ChargeInput>> = [],
  extra: Extra = {},
): ReferenceFlag {
  const palette: string[] = [];
  const ref = (hex: string) => {
    const at = palette.indexOf(hex);
    return at >= 0 ? at : palette.push(hex) - 1;
  };
  const used = new Map<string, number>();
  const name_ = (base: string) => {
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
  const doc: FlagDoc = {
    v: CURRENT_VERSION,
    name: capitalized(name.replace(/^the /, '')),
    ratio: { h, w },
    palette,
    field: { ...field, colors: field.colors.map(ref) } as Field,
    overlays: [],
    charges: [],
  };
  for (const part of parts.flat() as Array<OverlayInput | ChargeInput>) {
    if ('charge' in part) {
      doc.charges.push({ ...part, id: name_(part.id ?? part.charge), colors: part.colors.map(ref) });
    } else {
      const { fimbriation, ...rest } = part;
      doc.overlays.push({
        ...rest,
        id: name_(part.id ?? part.type),
        color: ref(part.color),
        ...(fimbriation ? { fimbriation: { color: ref(fimbriation.color), width: fimbriation.width } } : {}),
      } as Overlay);
    }
  }
  return {
    id,
    name,
    doc,
    ratio: { h, w },
    simplified: extra.note !== undefined,
    simplificationNote: extra.note ?? '',
    ...(extra.versionNote ? { versionNote: extra.versionNote } : {}),
    colorsApproximate: true,
    needsReview: true,
    source: 'encoded from memory; unverified',
    reviewDate: null,
    excludeFromMashup: extra.excludeFromMashup ?? false,
  };
}

// Fields

const stripes = (orientation: 'horizontal' | 'vertical', colors: string[], weights?: number[]): FieldInput => ({
  type: 'stripes', orientation, count: colors.length, colors, ...(weights ? { weights } : {}),
});
/** Level stripes from the top. */
export const level = (colors: string[], weights?: number[]) => stripes('horizontal', colors, weights);
/** Upright stripes from the hoist. */
export const upright = (colors: string[], weights?: number[]) => stripes('vertical', colors, weights);
/** Level stripes in two or more colors that repeat. */
export const repeating = (count: number, colors: string[]): FieldInput => ({
  type: 'stripes', orientation: 'horizontal', count, colors,
});
export const plain = (color: string): FieldInput => ({ type: 'plain', colors: [color] });
export const quartered = (...colors: string[]): FieldInput => ({ type: 'quartered', colors });
export const perSaltire = (...colors: string[]): FieldInput => ({ type: 'per-saltire', colors });
export const diagonal = (direction: DiagonalDirection, upper: string, lower: string): FieldInput => ({
  type: 'diagonal', direction, colors: [upper, lower],
});
/** Bands that fan out from the lower hoist corner, from the pole side around to the bottom edge. */
export const cornerRays = (colors: string[], weights: number[]): FieldInput => ({ type: 'corner-rays', corner: 'lower-hoist', colors, weights });
/** Give the edges between stripes waves. `depth` is crest to trough, in flag heights. */
export const wavy = (field: FieldInput, count: number, depth: number): FieldInput =>
  field.type === 'stripes' ? { ...field, wave: { count, depth } } : field;

// Overlays

type Edge = [color: string, width: number];
const edged = (edge?: Edge) => (edge ? { fimbriation: { color: edge[0], width: edge[1] } } : {});
export const canton = (w: number, h: number, color: string): OverlayInput => ({ type: 'canton', w, h, color });
export const triangle = (depth: number, color: string, edge?: Edge, base = 1): OverlayInput => ({
  type: 'hoist-triangle', depth, base, color, ...edged(edge),
});
export const trapezoid = (depth: number, end: number, color: string): OverlayInput => ({ type: 'hoist-trapezoid', depth, base: 1, end, color });
export const hoistBand = (width: number, color: string): OverlayInput => ({ type: 'hoist-band', width, color });
export const cross = (width: number, color: string, edge?: Edge): OverlayInput => ({ type: 'cross', width, color, ...edged(edge) });
export const nordicCross = (x: number, width: number, color: string, edge?: Edge): OverlayInput => ({
  type: 'nordic-cross', x, width, color, ...edged(edge),
});
export const saltire = (width: number, color: string, edge?: Edge): OverlayInput => ({ type: 'saltire', width, color, ...edged(edge) });
export const pall = (x: number, width: number, color: string, edge?: Edge): OverlayInput => ({ type: 'pall', x, width, color, ...edged(edge) });
export const bend = (direction: DiagonalDirection, width: number, color: string, edge?: Edge): OverlayInput => ({
  type: 'bend', direction, width, color, ...edged(edge),
});
export const border = (width: number, color: string): OverlayInput => ({ type: 'border', width, color });
export const fess = (y: number, width: number, color: string): OverlayInput => ({ type: 'fess', y, width, color });
export const pale = (x: number, width: number, color: string): OverlayInput => ({ type: 'pale', x, width, color });
export const lozenge = (w: number, h: number, color: string): OverlayInput => ({ type: 'lozenge', w, h, color });
export const pile = (from: 'hoist' | 'fly' | 'top' | 'bottom', length: number, base: number, color: string, edge?: Edge): OverlayInput => ({
  type: 'pile', from, length, base, color, ...edged(edge),
});

/** The Union Jack in the upper hoist corner. Its red diagonals are set to one side of the white ones. */
export const unionCanton = (w = 0.5, h = 0.5): OverlayInput[] => [
  { ...canton(w, h, UNION.blue), id: 'canton' },
  {
    type: 'saltire', id: 'union-saltire', region: 'canton', width: 1 / 15, offset: true, color: UNION.red,
    fimbriation: { color: UNION.white, width: 1 / 15 },
  },
  { type: 'cross', id: 'union-cross', region: 'canton', width: 1 / 5, color: UNION.red, fimbriation: { color: UNION.white, width: 1 / 15 } },
];
const UNION = { blue: '#012169', white: '#FFFFFF', red: '#C8102E' };

// Charges

interface More {
  rotation?: number;
  arrangement?: Arrangement;
  id?: string;
}
export const charge = (kind: string, x: number, y: number, size: number, color: string | string[], more: More = {}): ChargeInput => ({
  charge: kind, x, y, size, rotation: more.rotation ?? 0,
  arrangement: more.arrangement ?? { type: 'single' },
  colors: typeof color === 'string' ? [color] : color,
  ...(more.id ? { id: more.id } : {}),
});
export const star = (x: number, y: number, size: number, color: string, more?: More) => charge('star-5', x, y, size, color, more);
export const disc = (x: number, y: number, size: number, color: string, more?: More) => charge('disc', x, y, size, color, more);
export const crescent = (x: number, y: number, size: number, color: string, more?: More) => charge('crescent', x, y, size, color, more);
export const row = (count: number, spacing: number, angle = 0): { arrangement: Arrangement } => ({
  arrangement: { type: 'row', count, spacing, angle },
});
export const ring = (count: number, radius: number, start = 0, orient: 'upright' | 'outward' = 'upright'): { arrangement: Arrangement } => ({
  arrangement: { type: 'ring', count, radius, start, orient },
});
export const arc = (count: number, radius: number, from: number, to: number, orient: 'upright' | 'outward' = 'upright'): { arrangement: Arrangement } => ({
  arrangement: { type: 'arc', count, radius, from, to, orient },
});
/** Two stars turned against each other: a star with twice as many points. */
export const doubleStar = (kind: 'star-6' | 'star-7', x: number, y: number, size: number, color: string): ChargeInput[] => [
  charge(kind, x, y, size, color),
  charge(kind, x, y, size, color, { rotation: kind === 'star-6' ? 30 : 180 / 7, id: `${GROUND_PREFIX}${kind}` }),
];

const DEG = 180 / Math.PI;

/**
 * Ground on one side of the line from `a` to `b` (in flag heights, y down), laid as a row of squares
 * whose edges follow that line. It reaches `depth` deep, on the right-hand side as one walks from a to b
 * on the page. `aspect` is the flag's width in heights.
 */
export function ground(
  aspect: number,
  a: readonly [number, number],
  b: readonly [number, number],
  depth: number,
  color: string,
  count?: number,
): ChargeInput {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  const n = [-dy / length, dx / length] as const;
  return charge('square', ((a[0] + b[0]) / 2 + (n[0] * depth) / 2) / aspect, (a[1] + b[1]) / 2 + (n[1] * depth) / 2, depth / 0.8, color, {
    id: `${GROUND_PREFIX}ground`,
    rotation: Math.atan2(dy, dx) * DEG,
    // The squares overlap a little, so that no seam shows.
    ...row(count ?? Math.max(2, Math.ceil(length / depth / 0.98) + 1), depth * 0.98, Math.atan2(dy, dx) * DEG),
  });
}

/** Half a disc of the given radius (in flag heights), its round side facing `direction` (degrees clockwise from up). */
export const halfDisc = (x: number, y: number, radius: number, color: string, direction: number, copies = 41): ChargeInput =>
  charge('triangle', x, y, radius / Math.cos(Math.PI / 6), color, {
    id: `${GROUND_PREFIX}half-disc`,
    rotation: 180,
    // A fan of equilateral triangles with one corner at the center: the more, the rounder.
    ...arc(copies, radius / Math.sqrt(3), direction - 60, direction + 60, 'outward'),
  });
