import type { FlagDoc } from '../schema';
import { CURRENT_VERSION } from '../schema';

export interface Fixture {
  id: string;
  /** Common name of the country or territory. */
  name: string;
  doc: FlagDoc;
  /** "approximate": sRGB values close to the real colors but not checked against an official source. */
  colors: 'approximate' | 'official';
  /** True when the real flag has an emblem or detail that is left out here. */
  simplified: boolean;
  /** What is left out or approximated. */
  note?: string;
}

type Content = Pick<FlagDoc, 'palette' | 'field'> & Partial<Pick<FlagDoc, 'overlays' | 'charges'>>;

const flag = (id: string, name: string, [h, w]: [number, number], content: Content, simplifiedNote?: string): Fixture => ({
  id,
  name,
  doc: { v: CURRENT_VERSION, name, ratio: { h, w }, overlays: [], charges: [], ...content },
  colors: 'approximate',
  simplified: simplifiedNote !== undefined,
  ...(simplifiedNote === undefined ? {} : { note: simplifiedNote }),
});

/** Stripes that each have their own entry in the palette, in order. */
const stripes = (orientation: 'horizontal' | 'vertical', palette: string[]): Content => ({
  palette,
  field: { type: 'stripes', orientation, count: palette.length, colors: palette.map((_, i) => i) },
});
const level = (...palette: string[]) => stripes('horizontal', palette);
const upright = (...palette: string[]) => stripes('vertical', palette);
const single = { type: 'single' } as const;

const nordic = (palette: string[], x: number, width: number, edge?: number): Content => ({
  palette,
  field: { type: 'plain', colors: [0] },
  overlays: [
    {
      id: 'nordic-cross',
      type: 'nordic-cross',
      x,
      width,
      color: 1,
      ...(edge === undefined ? {} : { fimbriation: { color: 2, width: edge } }),
    },
  ],
});

/** Geometry of the South African pall, in flag heights: green 1/5, edging 1/15 on each side. */
const southAfricanTriangle = () => {
  // The arms run from the hoist corners to the center. The triangle sits inside them, a green
  // half-width and one edging in from the center line of each arm.
  const inset = 1 / 10 + 1 / 15;
  const arm = Math.hypot(0.75, 0.5);
  const base = 1 - (2 * inset * arm) / 0.75;
  return { base, depth: base / 2 };
};

export const FIXTURES: readonly Fixture[] = [
  flag('france', 'France', [2, 3], upright('#000091', '#FFFFFF', '#E1000F')),
  flag('germany', 'Germany', [3, 5], level('#000000', '#DD0000', '#FFCC00')),
  flag('italy', 'Italy', [2, 3], upright('#008C45', '#F4F5F0', '#CD212A')),
  flag('ireland', 'Ireland', [1, 2], upright('#169B62', '#FFFFFF', '#FF883E')),
  flag('cote-divoire', 'Côte d’Ivoire', [2, 3], upright('#FF8200', '#FFFFFF', '#009A44')),
  flag('romania', 'Romania', [2, 3], upright('#002B7F', '#FCD116', '#CE1126')),
  flag('chad', 'Chad', [2, 3], upright('#002664', '#FECB00', '#C60C30')),
  flag('nigeria', 'Nigeria', [1, 2], {
    palette: ['#008751', '#FFFFFF'],
    field: { type: 'stripes', orientation: 'vertical', count: 3, colors: [0, 1, 0] },
  }),
  flag('netherlands', 'Netherlands', [2, 3], level('#AD1D25', '#FFFFFF', '#1E4785')),
  flag('austria', 'Austria', [2, 3], {
    palette: ['#C8102E', '#FFFFFF'],
    field: { type: 'stripes', orientation: 'horizontal', count: 3, colors: [0, 1, 0] },
  }),
  flag('spain', 'Spain', [2, 3], {
    palette: ['#AA151B', '#F1BF00'],
    field: { type: 'stripes', orientation: 'horizontal', count: 3, weights: [1, 2, 1], colors: [0, 1, 0] },
  }, 'The coat of arms is left out.'),
  flag('thailand', 'Thailand', [2, 3], {
    palette: ['#A51931', '#F4F5F8', '#2D2A4A'],
    field: { type: 'stripes', orientation: 'horizontal', count: 5, weights: [1, 1, 2, 1, 1], colors: [0, 1, 2, 1, 0] },
  }),
  flag('indonesia', 'Indonesia', [2, 3], level('#CE1126', '#FFFFFF')),
  flag('monaco', 'Monaco', [4, 5], level('#CE1126', '#FFFFFF')),
  flag('poland', 'Poland', [5, 8], level('#FFFFFF', '#DC143C')),
  flag('ukraine', 'Ukraine', [2, 3], level('#0057B7', '#FFDD00')),
  flag('japan', 'Japan', [2, 3], {
    palette: ['#FFFFFF', '#BC002D'],
    field: { type: 'plain', colors: [0] },
    charges: [{ id: 'disc', charge: 'disc', x: 0.5, y: 0.5, size: 0.6, rotation: 0, arrangement: single, colors: [1] }],
  }),
  flag('bangladesh', 'Bangladesh', [3, 5], {
    palette: ['#006A4E', '#F42A41'],
    field: { type: 'plain', colors: [0] },
    charges: [{ id: 'disc', charge: 'disc', x: 0.45, y: 0.5, size: 2 / 3, rotation: 0, arrangement: single, colors: [1] }],
  }),
  flag('vietnam', 'Vietnam', [2, 3], {
    palette: ['#DA251D', '#FFFF00'],
    field: { type: 'plain', colors: [0] },
    charges: [{ id: 'star', charge: 'star-5', x: 0.5, y: 0.5, size: 0.6, rotation: 0, arrangement: single, colors: [1] }],
  }),
  flag('switzerland', 'Switzerland', [1, 1], {
    palette: ['#DA291C', '#FFFFFF'],
    field: { type: 'plain', colors: [0] },
    charges: [{ id: 'cross', charge: 'cross', x: 0.5, y: 0.5, size: 0.625, rotation: 0, arrangement: single, colors: [1] }],
  }),
  flag('denmark', 'Denmark', [28, 37], nordic(['#C8102E', '#FFFFFF'], 14 / 37, 4 / 28)),
  flag('sweden', 'Sweden', [5, 8], nordic(['#006AA7', '#FECC02'], 6 / 16, 1 / 5)),
  flag('finland', 'Finland', [11, 18], nordic(['#FFFFFF', '#002F6C'], 6.5 / 18, 3 / 11)),
  flag('norway', 'Norway', [8, 11], nordic(['#BA0C2F', '#00205B', '#FFFFFF'], 8 / 22, 2 / 16, 1 / 16)),
  flag('iceland', 'Iceland', [18, 25], nordic(['#02529C', '#DC1E35', '#FFFFFF'], 9 / 25, 2 / 18, 1 / 18)),
  flag('scotland', 'Scotland', [3, 5], {
    palette: ['#005EB8', '#FFFFFF'],
    field: { type: 'plain', colors: [0] },
    overlays: [{ id: 'saltire', type: 'saltire', width: 0.2, color: 1 }],
  }),
  flag('jamaica', 'Jamaica', [1, 2], {
    palette: ['#009B3A', '#000000', '#FED100'],
    field: { type: 'per-saltire', colors: [0, 1, 0, 1] },
    overlays: [{ id: 'saltire', type: 'saltire', width: 1 / 6, color: 2 }],
  }),
  flag('czechia', 'Czechia', [2, 3], {
    palette: ['#FFFFFF', '#D7141A', '#11457E'],
    field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
    overlays: [{ id: 'hoist-triangle', type: 'hoist-triangle', depth: 0.5, base: 1, color: 2 }],
  }),
  flag('tanzania', 'Tanzania', [2, 3], {
    palette: ['#1EB53A', '#00A3DD', '#000000', '#FCD116'],
    field: { type: 'diagonal', direction: 'bend-sinister', colors: [0, 1] },
    overlays: [
      { id: 'bend', type: 'bend', direction: 'bend-sinister', width: 0.26, color: 2, fimbriation: { color: 3, width: 0.065 } },
    ],
  }),
  flag('trinidad-and-tobago', 'Trinidad and Tobago', [3, 5], {
    palette: ['#DA1A35', '#000000', '#FFFFFF'],
    field: { type: 'plain', colors: [0] },
    overlays: [{ id: 'bend', type: 'bend', direction: 'bend', width: 2 / 9, color: 1, fimbriation: { color: 2, width: 1 / 18 } }],
  }),
  flag('south-africa', 'South Africa', [2, 3], {
    palette: ['#E03C31', '#001489', '#007749', '#FFFFFF', '#000000', '#FFB81C'],
    field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
    overlays: [
      { id: 'pall', type: 'pall', x: 0.5, width: 1 / 5, color: 2, fimbriation: { color: 3, width: 1 / 15 } },
      // The gold edging covers the white one on the pole side.
      { id: 'hoist-triangle', type: 'hoist-triangle', ...southAfricanTriangle(), color: 4, fimbriation: { color: 5, width: 1 / 15 } },
    ],
  }),
  flag('guyana', 'Guyana', [3, 5], {
    palette: ['#009E49', '#FCD116', '#FFFFFF', '#CE1126', '#000000'],
    field: { type: 'plain', colors: [0] },
    overlays: [
      { id: 'pile', type: 'pile', from: 'hoist', length: 0.96, base: 0.95, color: 1, fimbriation: { color: 2, width: 0.03 } },
      { id: 'hoist-triangle', type: 'hoist-triangle', depth: 0.45, base: 0.92, color: 3, fimbriation: { color: 4, width: 0.045 } },
    ],
  }),
  flag('bahrain', 'Bahrain', [3, 5], {
    palette: ['#DA291C', '#FFFFFF'],
    field: { type: 'plain', colors: [0] },
    overlays: [{ id: 'hoist-band', type: 'hoist-band', width: 0.4, serration: { teeth: 5, depth: 0.15 }, color: 1 }],
  }),
  flag('qatar', 'Qatar', [11, 28], {
    palette: ['#8A1538', '#FFFFFF'],
    field: { type: 'plain', colors: [0] },
    overlays: [{ id: 'hoist-band', type: 'hoist-band', width: 0.36, serration: { teeth: 9, depth: 0.08 }, color: 1 }],
  }),
  flag('panama', 'Panama', [2, 3], {
    palette: ['#FFFFFF', '#DA121A', '#072357'],
    field: { type: 'quartered', colors: [0, 1, 2, 0] },
    charges: [
      { id: 'star', charge: 'star-5', x: 0.25, y: 0.25, size: 0.25, rotation: 0, arrangement: single, colors: [2] },
      { id: 'star-2', charge: 'star-5', x: 0.75, y: 0.75, size: 0.25, rotation: 0, arrangement: single, colors: [1] },
    ],
  }),
  flag('greece', 'Greece', [2, 3], {
    palette: ['#004C98', '#FFFFFF'],
    field: { type: 'stripes', orientation: 'horizontal', count: 9, colors: [0, 1] },
    overlays: [
      { id: 'canton', type: 'canton', w: 10 / 27, h: 5 / 9, color: 0 },
      { id: 'cross', type: 'cross', region: 'canton', width: 1 / 5, color: 1 },
    ],
  }),
  flag('united-states', 'United States', [10, 19], {
    palette: ['#B31942', '#FFFFFF', '#0A3161'],
    field: { type: 'stripes', orientation: 'horizontal', count: 13, colors: [0, 1] },
    overlays: [{ id: 'canton', type: 'canton', w: 0.4, h: 7 / 13, color: 2 }],
    // Nine rows of stars, six and five by turns.
    charges: Array.from({ length: 9 }, (_, i) => ({
      id: `stars-${i + 1}`,
      charge: 'star-5',
      x: 0.2,
      y: ((i + 1) * 7) / 130,
      size: 0.0616,
      rotation: 0,
      arrangement: { type: 'row' as const, count: i % 2 ? 5 : 6, spacing: 0.76 / 6, angle: 0 },
      colors: [1],
    })),
  }),
  flag('united-kingdom', 'United Kingdom', [1, 2], {
    palette: ['#012169', '#FFFFFF', '#C8102E'],
    field: { type: 'plain', colors: [0] },
    overlays: [
      { id: 'saltire', type: 'saltire', width: 1 / 5, color: 1 },
      { id: 'saltire-2', type: 'saltire', width: 1 / 15, color: 2 },
      { id: 'cross', type: 'cross', width: 1 / 5, color: 2, fimbriation: { color: 1, width: 1 / 15 } },
    ],
  }, 'The red saltire is centered here; on the real flag its arms are offset.'),
];

const byId = new Map(FIXTURES.map((f) => [f.id, f]));
export const getFixture = (id: string): Fixture | undefined => byId.get(id);
