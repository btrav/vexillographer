import * as art from './drawings';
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
  /** Everyday words to search by, beyond those in the term and the explanation. */
  keywords: string;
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
const crescent = (R = 0.5, cx = 0): string => {
  const r = 0.8 * R;
  const shift = 0.25 * R;
  // Where the circles cross, relative to each center.
  const x = (R * R - r * r + shift * shift) / (2 * shift);
  const y = Math.sqrt(R * R - x * x);
  const outer = (Math.atan2(x, y) * 180) / Math.PI;
  const inner = (Math.atan2(x - shift, y) * 180) / Math.PI;
  return `M${f(cx + x)} ${f(-y)}${arc(cx, 0, R, outer, -180 - outer)}${arc(cx + shift, 0, r, 180 - inner - 360, inner)}Z`;
};

const one = (id: string, term: string, explanation: string, keywords: string, d: string): ChargeDef => ({
  id,
  term,
  explanation,
  keywords,
  slots: [{ name: term, d }],
});

const DEFS: ChargeDef[] = [
  one('star-5', 'Mullet', 'A star with five straight-sided points.', 'star five 5 pointed', star(5, 0.190983)),
  one('star-6', 'Mullet of six', 'A star with six points.', 'star six 6 pointed hexagram', star(6, 0.288675)),
  one('star-7', 'Mullet of seven', 'A star with seven points.', 'star seven 7 pointed', star(7, 0.222521)),
  one('star-8', 'Mullet of eight', 'A star with eight points.', 'star eight 8 pointed', star(8, 0.27)),
  one('star-12', 'Mullet of twelve', 'A star with twelve short points.', 'star twelve 12 pointed burst', star(12, 0.32)),
  one('disc', 'Roundel', 'A plain filled circle.', 'disc disk dot ball round sun moon', circle(0.5)),
  one('ring', 'Annulet', 'A circle with a hole through it.', 'ring hoop round', circle(0.5) + circle(0.36, false)),
  one('crescent', 'Crescent', 'A curved moon shape. Here its horns point away from the pole.', 'moon half night', crescent()),
  {
    id: 'crescent-star',
    term: 'Crescent and mullet',
    explanation: 'A moon with a star between its horns, which point away from the pole.',
    keywords: 'moon star night pair',
    slots: [
      { name: 'Crescent', d: crescent(0.46, -0.04) },
      { name: 'Star', d: art.starInHorns },
    ],
  },
  {
    id: 'sun',
    term: 'Sun',
    explanation: 'A disc with sixteen straight rays around it.',
    keywords: 'sunshine sunburst star day light',
    slots: [
      { name: 'Rays', d: rays(16, 0.32) },
      { name: 'Disc', d: circle(0.28) },
    ],
  },
  {
    id: 'rising-sun',
    term: 'Rising sun',
    explanation: 'Half a sun with rays, as if on the horizon.',
    keywords: 'sunrise dawn sunset half demi morning horizon',
    slots: [
      { name: 'Rays', d: art.risingRays },
      { name: 'Disc', d: art.risingDisc },
    ],
  },
  one(
    'cross',
    'Cross couped',
    'A cross whose arms stop short of the edges, like a plus sign.',
    'plus swiss aid x saltire',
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
    'arrowhead pyramid',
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
    'diamond rhombus',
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
    'box block rectangle',
    poly([
      [-0.4, -0.4],
      [0.4, -0.4],
      [0.4, 0.4],
      [-0.4, 0.4],
    ]),
  ),

  // Plants
  one('maple-leaf', 'Maple leaf', 'A broad leaf with eleven points and a stem.', 'canada tree autumn fall plant', art.mapleLeaf),
  one('trefoil', 'Trefoil slipped', 'Three round leaves on a stem.', 'shamrock clover leaf ireland luck club plant', art.trefoil),
  one('fleur-de-lis', 'Fleur-de-lis', 'A stylized lily with three petals tied by a band.', 'lily iris flower france quebec scout', art.fleurDeLis),
  one('conifer', 'Fir tree', 'A tree with three pointed tiers.', 'pine spruce cedar evergreen conifer christmas forest wood', art.conifer),
  one('tree', 'Tree', 'A broad, rounded tree with a trunk.', 'oak broadleaf forest wood park', art.tree),
  one('wheat-ear', 'Ear of wheat', 'An upright stalk with nine grains.', 'grain corn barley rice harvest farm bread cereal', art.wheatEar),

  // Animals, facing the pole
  one('eagle', 'Eagle displayed', 'An eagle seen from the front with its wings spread, looking toward the pole.', 'bird hawk falcon wings', art.eagle),
  one('bird', 'Bird volant', 'A bird in flight, facing the pole.', 'dove gull pigeon peace flying wing', art.bird),
  one('fish', 'Fish naiant', 'A fish swimming toward the pole.', 'sea fishing river ocean', art.fish),
  one('scallop', 'Escallop', 'A ribbed seashell with its hinge at the top.', 'shell scallop sea beach pilgrim santiago', art.scallop),

  // Land and sea
  {
    id: 'mountain',
    term: 'Mountain',
    explanation: 'Two peaks, the higher one with a cap of snow.',
    keywords: 'hill peak alps volcano snow',
    slots: [
      { name: 'Rock', d: art.mountain },
      { name: 'Snowcap', d: art.snow },
    ],
  },
  one('waves', 'Bars wavy', 'Three wavy lines, the usual sign for water.', 'water sea river ocean wave lake', art.waves),
  one('ship', 'Sailboat', 'A boat with two sails.', 'ship boat sailing yacht sea harbor', art.ship),
  one('anchor', 'Anchor', 'A ship’s anchor, upright.', 'harbor port navy sea sailor', art.anchor),

  // Things people make
  one('tower', 'Tower', 'A stone tower with battlements, a window and a gate.', 'castle fort fortress gate city', art.tower),
  one('crown', 'Crown', 'A crown with three points, each tipped with a ball.', 'king queen royal coronet', art.crown),
  one('key', 'Key palewise', 'An upright key with its teeth at the bottom.', 'lock door unlock', art.key),
  one('sword', 'Sword erect', 'An upright sword, point upward.', 'blade knight justice', art.sword),
  one('cog', 'Cogwheel', 'A wheel with eight teeth, as in a machine.', 'gear industry machine work settings', art.cog),
  one('wheel', 'Wheel', 'A wheel with eight spokes.', 'cart wagon spokes travel', art.wheel),
  one('heart', 'Heart', 'A plain heart, as on a playing card.', 'love', art.heart),
];

/** The curated library, in display order. */
export const CHARGES: readonly ChargeDef[] = DEFS;

const byId = new Map(DEFS.map((c) => [c.id, c]));

export const getCharge = (id: string): ChargeDef | undefined => byId.get(id);
