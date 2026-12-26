import { arc } from './path';

/**
 * A charge is a symbol placed on a flag. It is pure data: one path per color slot, drawn on a
 * unit grid that is centered on 0,0 and spans -0.5..0.5 (y down). Paths may use only absolute
 * M, L, C and Z commands, so that placing a charge is a matter of mapping coordinate pairs.
 */
export interface ChargeDef {
  id: string;
  /** Proper term, shown first. */
  term: string;
  /** Plain explanation, shown beneath. */
  explanation: string;
  /** Color slots, in paint order. One or two. */
  slots: ReadonlyArray<{ name: string; d: string }>;
}

const f = (n: number): string => String(Math.round(n * 1e5) / 1e5 + 0);
const poly = (pts: ReadonlyArray<readonly [number, number]>): string =>
  `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

/** Star polygon with `points` tips at radius 0.5, first tip straight up. */
const star = (points: number, inner: number): string =>
  poly(
    Array.from({ length: points * 2 }, (_, k) => {
      const a = (k * Math.PI) / points;
      const r = k % 2 ? inner : 0.5;
      return [r * Math.sin(a), -r * Math.cos(a)] as const;
    }),
  );

const circle = (r: number, clockwise = true): string =>
  `M0 ${f(-r)}${clockwise ? arc(0, 0, r, 0, 360) : arc(0, 0, r, 360, 0)}Z`;

/** Straight-edged rays, separate from the disc so that they can take their own color. */
const rays = (count: number, base: number): string =>
  Array.from({ length: count }, (_, k) => {
    const a = (k * 2 * Math.PI) / count;
    const half = (Math.PI / count) * 0.62;
    const at = (r: number, t: number) => [r * Math.sin(t), -r * Math.cos(t)] as const;
    return poly([at(base, a - half), at(0.5, a), at(base, a + half)]);
  }).join('');

/** Crescent with its horns toward the fly: a disc less a smaller disc shifted toward the fly. */
const crescent = (): string => {
  const R = 0.5;
  const r = 0.4;
  const shift = 0.125;
  // Where the circles cross, relative to each center.
  const x = (R * R - r * r + shift * shift) / (2 * shift);
  const y = Math.sqrt(R * R - x * x);
  const outer = (Math.atan2(x, y) * 180) / Math.PI;
  const inner = (Math.atan2(x - shift, y) * 180) / Math.PI;
  return `M${f(x)} ${f(-y)}${arc(0, 0, R, outer, -180 - outer)}${arc(shift, 0, r, 180 - inner - 360, inner)}Z`;
};

const one = (id: string, term: string, explanation: string, d: string): ChargeDef => ({
  id,
  term,
  explanation,
  slots: [{ name: term, d }],
});

const DEFS: ChargeDef[] = [
  one('star-5', 'Mullet', 'A star with five straight-sided points.', star(5, 0.190983)),
  one('star-6', 'Mullet of six', 'A star with six points.', star(6, 0.288675)),
  one('star-7', 'Mullet of seven', 'A star with seven points.', star(7, 0.222521)),
  one('disc', 'Roundel', 'A plain filled circle.', circle(0.5)),
  one('ring', 'Annulet', 'A circle with a hole through it.', circle(0.5) + circle(0.36, false)),
  one('crescent', 'Crescent', 'A curved moon shape. Here its horns point away from the pole.', crescent()),
  {
    id: 'sun',
    term: 'Sun',
    explanation: 'A disc with sixteen straight rays around it.',
    slots: [
      { name: 'Rays', d: rays(16, 0.32) },
      { name: 'Disc', d: circle(0.28) },
    ],
  },
  one(
    'cross',
    'Cross couped',
    'A cross whose arms stop short of the edges, like a plus sign.',
    poly([
      [-0.15, -0.5],
      [0.15, -0.5],
      [0.15, -0.15],
      [0.5, -0.15],
      [0.5, 0.15],
      [0.15, 0.15],
      [0.15, 0.5],
      [-0.15, 0.5],
      [-0.15, 0.15],
      [-0.5, 0.15],
      [-0.5, -0.15],
      [-0.15, -0.15],
    ]),
  ),
  one(
    'triangle',
    'Triangle',
    'Three equal sides, point upward.',
    poly([
      [0, -0.5],
      [0.433013, 0.25],
      [-0.433013, 0.25],
    ]),
  ),
  one(
    'diamond',
    'Lozenge',
    'A diamond, taller than it is wide.',
    poly([
      [0, -0.5],
      [0.32, 0],
      [0, 0.5],
      [-0.32, 0],
    ]),
  ),
  one(
    'square',
    'Square billet',
    'A plain square. The classic billet is an upright rectangle.',
    poly([
      [-0.4, -0.4],
      [0.4, -0.4],
      [0.4, 0.4],
      [-0.4, 0.4],
    ]),
  ),
];

/** The curated library, in display order. */
export const CHARGES: readonly ChargeDef[] = DEFS;

const byId = new Map(DEFS.map((c) => [c.id, c]));

export const getCharge = (id: string): ChargeDef | undefined => byId.get(id);
