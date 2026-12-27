import { normalizePalette, setFimbriation, withoutHidden } from './edit';
import { getSwatch, type SwatchId } from './palette';
import { listParts, type Part } from './parts';
import { CURRENT_VERSION } from './limits';
import type { Charge, Field, FlagDoc, Overlay } from './schema';
import { isEdgedTriband } from './stripes';
import { isLoneDisc } from './variants';

export type LayoutId =
  | 'horizontal-triband' | 'vertical-triband' | 'bicolor' | 'plain-charge' | 'canton' | 'nordic-cross'
  | 'centered-cross' | 'saltire' | 'hoist-triangle' | 'multi-stripe' | 'quartered' | 'diagonal' | 'bend'
  | 'pall' | 'border' | 'spanish-fess' | 'canadian-pale' | 'hoist-band' | 'per-saltire'
  | 'diagonal-triband' | 'chevron' | 'pile' | 'lozenge' | 'serrated-hoist-band' | 'checky' | 'gyronny'
  | 'stripes-canton'
  | 'hoist-triangle-stripes' | 'hoist-band-stripes' | 'bicolor-canton' | 'cross-quarters' | 'cross-saltire'
  | 'fimbriated-triband' | 'hoist-trapezoid' | 'corner-rays' | 'wavy-stripes' | 'pile-bicolor' | 'disc'
  | 'saltire-per-saltire';

export interface LayoutVariant {
  id: string;
  term: string;
  explanation: string;
}

export interface CreateOptions {
  /** Id from `Layout.variants`. Defaults to the first. */
  variant?: string;
  /**
   * Edging for the overlay in `Layout.edging`, as a hex color. Left out, the default flag has its own edging and one
   * in colors of your choice has none.
   */
  edging?: string;
  /** Defaults to 2:3. */
  ratio?: { h: number; w: number };
  name?: string;
}

export interface Layout {
  id: LayoutId;
  /** Proper term, shown first. */
  term: string;
  /** Plain explanation, shown beneath. */
  explanation: string;
  /** Selectable parts, in paint order, without the edging described under `edging`. */
  parts: readonly Part[];
  /**
   * The overlay that needs an edging for light to meet dark on every side, because it touches parts that also
   * touch each other. Set for seven layouts; the default flag has the edging.
   */
  edging?: { overlayId: string; hex: string };
  /** Directions the layout comes in. Empty when there is only one. */
  variants: readonly LayoutVariant[];
  /** Real flags that use it, by name: two, or one where no second is a good fit. */
  examples: readonly [string, string?];
  /** Build a document. Hex colors go to `parts` in order; missing ones keep their defaults. */
  create(colors?: readonly string[], options?: CreateOptions): FlagDoc;
}

/** Color references in a structure are simply the position of the part they color. */
interface Structure {
  field: Field;
  overlays?: Overlay[];
  charges?: Charge[];
}

interface Preset {
  id: LayoutId;
  term: string;
  explanation: string;
  examples: [string, string?];
  colors: SwatchId[];
  /** Color of an edging around the first overlay. */
  edging?: SwatchId;
  variants?: LayoutVariant[];
  build(variant: string | undefined): Structure;
}

const LEVEL_UPRIGHT: LayoutVariant[] = [
  { id: 'horizontal', term: 'Horizontal', explanation: 'Level stripes.' },
  { id: 'vertical', term: 'Vertical', explanation: 'Upright stripes.' },
];
const DIAGONALS: LayoutVariant[] = [
  { id: 'bend', term: 'Bend', explanation: 'Falls from the top corner by the pole.' },
  { id: 'bend-sinister', term: 'Bend sinister', explanation: 'Rises from the bottom corner by the pole.' },
];
const orientation = (v: string | undefined) => (v === 'vertical' ? 'vertical' : 'horizontal');
const direction = (v: string | undefined) => (v === 'bend-sinister' ? 'bend-sinister' : 'bend');

const PRESETS: Preset[] = [
  {
    id: 'horizontal-triband',
    term: 'Horizontal triband',
    explanation: 'Three level stripes.',
    examples: ['Netherlands', 'Germany'],
    colors: ['red', 'white', 'blue'],
    build: () => ({ field: { type: 'stripes', orientation: 'horizontal', count: 3, colors: [0, 1, 2] } }),
  },
  {
    id: 'vertical-triband',
    term: 'Vertical triband',
    explanation: 'Three upright stripes.',
    examples: ['France', 'Italy'],
    colors: ['blue', 'yellow', 'red'],
    build: () => ({ field: { type: 'stripes', orientation: 'vertical', count: 3, colors: [0, 1, 2] } }),
  },
  {
    id: 'bicolor',
    term: 'Bicolor',
    explanation: 'Two stripes, level or upright.',
    examples: ['Poland', 'Ukraine'],
    colors: ['white', 'red'],
    variants: LEVEL_UPRIGHT,
    build: (v) => ({ field: { type: 'stripes', orientation: orientation(v), count: 2, colors: [0, 1] } }),
  },
  {
    id: 'plain-charge',
    term: 'Plain field with a charge',
    explanation: 'One color with a single symbol.',
    examples: ['Vietnam', 'Switzerland'],
    colors: ['red', 'yellow'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      charges: [{ id: 'star', charge: 'star-5', x: 0.5, y: 0.5, size: 0.6, rotation: 0, arrangement: { type: 'single' }, colors: [1] }],
    }),
  },
  {
    id: 'canton',
    term: 'Canton',
    explanation: 'A box in the upper corner by the pole.',
    examples: ['Tonga', 'Samoa'],
    colors: ['green', 'white', 'red'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'canton', type: 'canton', w: 0.4, h: 0.5, color: 1 }],
      charges: [{ id: 'star', charge: 'star-5', x: 0.2, y: 0.26, size: 0.3, rotation: 0, arrangement: { type: 'single' }, colors: [2] }],
    }),
  },
  {
    id: 'nordic-cross',
    term: 'Nordic cross',
    explanation: 'A cross set toward the pole.',
    examples: ['Denmark', 'Sweden'],
    colors: ['red', 'white'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'nordic-cross', type: 'nordic-cross', x: 0.36, width: 0.18, color: 1 }],
    }),
  },
  {
    id: 'centered-cross',
    term: 'Centered cross',
    explanation: 'An upright cross in the middle.',
    examples: ['England', 'Georgia'],
    colors: ['white', 'red'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'cross', type: 'cross', width: 0.2, color: 1 }],
    }),
  },
  {
    id: 'saltire',
    term: 'Saltire',
    explanation: 'A diagonal cross.',
    examples: ['Scotland', 'Jersey'],
    colors: ['blue', 'white'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'saltire', type: 'saltire', width: 0.2, color: 1 }],
    }),
  },
  {
    id: 'hoist-triangle',
    term: 'Hoist triangle',
    explanation: 'A triangle at the pole.',
    examples: ['Czechia', 'Philippines'],
    colors: ['white', 'red', 'blue'],
    edging: 'white',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
      overlays: [{ id: 'hoist-triangle', type: 'hoist-triangle', depth: 0.45, base: 1, color: 2 }],
    }),
  },
  {
    id: 'multi-stripe',
    term: 'Multi-stripe',
    explanation: 'Four or more stripes.',
    examples: ['Thailand', 'Mauritius'],
    colors: ['navy', 'yellow', 'green', 'yellow', 'navy'],
    variants: LEVEL_UPRIGHT,
    build: (v) => ({ field: { type: 'stripes', orientation: orientation(v), count: 5, colors: [0, 1, 2, 3, 4] } }),
  },
  {
    id: 'quartered',
    term: 'Quartered',
    explanation: 'Four rectangles.',
    examples: ['Panama', 'Maryland'],
    colors: ['white', 'red', 'blue', 'white'],
    build: () => ({ field: { type: 'quartered', colors: [0, 1, 2, 3] } }),
  },
  {
    id: 'diagonal',
    term: 'Per bend',
    explanation: 'Divided in two by a diagonal line.',
    examples: ['Papua New Guinea', 'Bhutan'],
    colors: ['maroon', 'yellow'],
    variants: DIAGONALS,
    build: (v) => ({ field: { type: 'diagonal', direction: direction(v), colors: [0, 1] } }),
  },
  {
    id: 'bend',
    term: 'Bend',
    explanation: 'A diagonal band on one color.',
    examples: ['Trinidad and Tobago', 'Democratic Republic of the Congo'],
    colors: ['light-blue', 'white'],
    variants: DIAGONALS,
    build: (v) => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'bend', type: 'bend', direction: direction(v), width: 0.25, color: 1 }],
    }),
  },
  {
    id: 'pall',
    term: 'Pall',
    explanation: 'A Y shape on its side.',
    examples: ['South Africa', 'Vanuatu'],
    colors: ['red', 'blue', 'black', 'yellow'],
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
      overlays: [
        // Reaches under the arms of the pall, which trims it to the space between them.
        { id: 'hoist-triangle', type: 'hoist-triangle', depth: 0.5, base: 1, color: 2 },
        { id: 'pall', type: 'pall', x: 0.5, width: 0.24, color: 3 },
      ],
    }),
  },
  {
    id: 'border',
    term: 'Border',
    explanation: 'A frame around the edge.',
    examples: ['Montenegro', 'Maldives'],
    colors: ['red', 'yellow'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'border', type: 'border', width: 0.1, color: 1 }],
    }),
  },
  {
    id: 'spanish-fess',
    term: 'Spanish fess',
    explanation: 'Three level stripes, the middle one twice as tall.',
    examples: ['Spain', 'Lebanon'],
    colors: ['red', 'yellow', 'red'],
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 3, weights: [1, 2, 1], colors: [0, 1, 2] },
    }),
  },
  {
    id: 'canadian-pale',
    term: 'Canadian pale',
    explanation: 'Three upright stripes, the middle one twice as wide.',
    examples: ['Canada', 'Saint Vincent and the Grenadines'],
    colors: ['red', 'white', 'red'],
    build: () => ({
      field: { type: 'stripes', orientation: 'vertical', count: 3, weights: [1, 2, 1], colors: [0, 1, 2] },
    }),
  },
  {
    id: 'hoist-band',
    term: 'Hoist band',
    explanation: 'An upright bar at the pole.',
    examples: ['Madagascar', 'Benin'],
    colors: ['yellow', 'red', 'green'],
    edging: 'yellow',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
      overlays: [{ id: 'hoist-band', type: 'hoist-band', width: 1 / 3, color: 2 }],
    }),
  },
  {
    id: 'per-saltire',
    term: 'Per saltire',
    explanation: 'Four triangles that meet in the center.',
    examples: ['Grenada', 'Signal flag Z'],
    colors: ['yellow', 'green', 'yellow', 'green'],
    build: () => ({ field: { type: 'per-saltire', colors: [0, 1, 2, 3] } }),
  },
  {
    id: 'diagonal-triband',
    term: 'Diagonal triband',
    explanation: 'A diagonal band between two colors.',
    examples: ['Tanzania', 'Republic of the Congo'],
    colors: ['green', 'red', 'yellow'],
    variants: [DIAGONALS[1]!, DIAGONALS[0]!],
    build: (v) => {
      const way = direction(v ?? 'bend-sinister');
      return {
        field: { type: 'diagonal', direction: way, colors: [0, 1] },
        overlays: [{ id: 'bend', type: 'bend', direction: way, width: 0.3, color: 2 }],
      };
    },
  },
  {
    id: 'chevron',
    term: 'Chevron',
    explanation: 'A band bent into a V shape.',
    examples: ['Timor-Leste', 'Guyana'],
    colors: ['navy', 'white'],
    variants: [
      { id: 'hoist', term: 'From the hoist', explanation: 'Points away from the pole.' },
      { id: 'bottom', term: 'Upright', explanation: 'Points up, as on a coat of arms.' },
    ],
    build: (v) => ({
      field: { type: 'plain', colors: [0] },
      overlays: [
        v === 'bottom'
          ? { id: 'chevron', type: 'chevron', from: 'bottom', depth: 0.75, width: 0.2, color: 1 }
          : { id: 'chevron', type: 'chevron', from: 'hoist', depth: 0.55, width: 0.2, color: 1 },
      ],
    }),
  },
  {
    id: 'pile',
    term: 'Pile',
    explanation: 'A long triangle from the pole to the free end.',
    examples: ['Guyana', 'American Samoa'],
    colors: ['green', 'yellow'],
    variants: [
      { id: 'hoist', term: 'From the hoist', explanation: 'Narrows toward the free end.' },
      { id: 'fly', term: 'From the fly', explanation: 'Narrows toward the pole.' },
    ],
    build: (v) => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'pile', type: 'pile', from: v === 'fly' ? 'fly' : 'hoist', length: 1, base: 1, color: 1 }],
    }),
  },
  {
    id: 'lozenge',
    term: 'Lozenge',
    explanation: 'A diamond in the center.',
    examples: ['Brazil', 'Saint Vincent and the Grenadines'],
    colors: ['purple', 'white'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'lozenge', type: 'lozenge', w: 0.8, h: 0.8, color: 1 }],
    }),
  },
  {
    id: 'serrated-hoist-band',
    term: 'Serrated hoist band',
    explanation: 'A bar at the pole with a zigzag edge.',
    examples: ['Bahrain', 'Qatar'],
    colors: ['maroon', 'white'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'hoist-band', type: 'hoist-band', width: 0.4, serration: { teeth: 7, depth: 0.1 }, color: 1 }],
    }),
  },
  {
    id: 'checky',
    term: 'Checky',
    explanation: 'A checkerboard.',
    examples: ['North Brabant', 'Croatia'],
    colors: ['red', 'white'],
    build: () => ({ field: { type: 'checky', columns: 6, rows: 4, colors: [0, 1] } }),
  },
  {
    id: 'gyronny',
    term: 'Gyronny',
    explanation: 'Wedges that meet in the center.',
    examples: ['North Macedonia', 'Arizona'],
    colors: ['yellow', 'navy'],
    variants: [
      { id: '8', term: 'Of eight', explanation: 'Eight wedges, the classic form.' },
      { id: '16', term: 'Of sixteen', explanation: 'Sixteen narrower wedges.' },
    ],
    build: (v) => ({ field: { type: 'gyronny', rays: v === '16' ? 16 : 8, colors: [0, 1] } }),
  },
  {
    id: 'stripes-canton',
    term: 'Stripes with a canton',
    explanation: 'Level stripes with a box in the corner.',
    examples: ['United States', 'Liberia'],
    colors: ['green', 'white', 'navy'],
    edging: 'white',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 9, colors: [0, 1] },
      overlays: [{ id: 'canton', type: 'canton', w: 0.4, h: 5 / 9, color: 2 }],
    }),
  },
  {
    id: 'hoist-triangle-stripes',
    term: 'Hoist triangle with stripes',
    explanation: 'A triangle at the pole over three level stripes.',
    examples: ['Sudan', 'Jordan'],
    colors: ['light-blue', 'white', 'green', 'navy'],
    edging: 'white',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 3, colors: [0, 1, 2] },
      overlays: [{ id: 'hoist-triangle', type: 'hoist-triangle', depth: 0.4, base: 1, color: 3 }],
    }),
  },
  {
    id: 'hoist-band-stripes',
    term: 'Hoist band with stripes',
    explanation: 'An upright bar at the pole beside three level stripes.',
    examples: ['United Arab Emirates', 'Oman'],
    colors: ['orange', 'white', 'blue', 'navy'],
    edging: 'white',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 3, colors: [0, 1, 2] },
      overlays: [{ id: 'hoist-band', type: 'hoist-band', width: 0.28, color: 3 }],
    }),
  },
  {
    id: 'bicolor-canton',
    term: 'Canton on a bicolor',
    explanation: 'Two level stripes with a box in the upper corner by the pole.',
    examples: ['Chile', 'La Demajagua, Cuba'],
    colors: ['yellow', 'green', 'navy'],
    edging: 'yellow',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
      overlays: [{ id: 'canton', type: 'canton', w: 1 / 3, h: 0.5, color: 2 }],
    }),
  },
  {
    id: 'cross-quarters',
    term: 'Cross with quarters',
    explanation: 'An upright cross between four colored rectangles.',
    examples: ['Dominican Republic', 'Saint-Malo'],
    colors: ['green', 'navy', 'navy', 'green', 'white'],
    build: () => ({
      field: { type: 'quartered', colors: [0, 1, 2, 3] },
      overlays: [{ id: 'cross', type: 'cross', width: 0.2, color: 4 }],
    }),
  },
  {
    id: 'cross-saltire',
    term: 'Cross and saltire',
    explanation: 'An upright cross laid over a diagonal one.',
    examples: ['United Kingdom', 'Basque Country'],
    colors: ['green', 'white', 'black', 'white', 'red'],
    build: () => ({
      field: { type: 'plain', colors: [0] },
      overlays: [
        { id: 'saltire', type: 'saltire', width: 0.1, color: 2, fimbriation: { color: 1, width: 0.05 } },
        { id: 'cross', type: 'cross', width: 0.2, color: 4, fimbriation: { color: 3, width: 0.06 } },
      ],
    }),
  },
  {
    id: 'fimbriated-triband',
    term: 'Fimbriated triband',
    explanation: 'Three stripes kept apart by thin edging.',
    examples: ['Botswana', 'Kenya'],
    colors: ['green', 'white', 'navy', 'white', 'orange'],
    variants: LEVEL_UPRIGHT,
    build: (v) => ({
      field: { type: 'stripes', orientation: orientation(v), count: 5, weights: [4, 1, 4, 1, 4], colors: [0, 1, 2, 3, 4] },
    }),
  },
  {
    id: 'hoist-trapezoid',
    term: 'Hoist trapezoid',
    explanation: 'A shape at the pole that narrows to a flat end, over three level stripes.',
    examples: ['Kuwait'],
    colors: ['orange', 'white', 'light-blue', 'maroon'],
    edging: 'white',
    build: () => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 3, colors: [0, 1, 2] },
      overlays: [{ id: 'hoist-trapezoid', type: 'hoist-trapezoid', depth: 0.3, base: 1, end: 1 / 3, color: 3 }],
    }),
  },
  {
    id: 'corner-rays',
    term: 'Rays from a corner',
    explanation: 'Bands that fan out from a corner by the pole.',
    examples: ['Seychelles', 'Marshall Islands'],
    colors: ['navy', 'yellow', 'light-blue', 'white', 'orange'],
    variants: [
      { id: 'lower-hoist', term: 'From below', explanation: 'Start at the bottom corner by the pole.' },
      { id: 'upper-hoist', term: 'From above', explanation: 'Start at the top corner by the pole.' },
    ],
    build: (v) => ({ field: { type: 'corner-rays', corner: v === 'upper-hoist' ? 'upper-hoist' : 'lower-hoist', colors: [0, 1, 2, 3, 4] } }),
  },
  {
    id: 'wavy-stripes',
    term: 'Wavy stripes',
    explanation: 'Stripes with wavy edges, like water.',
    examples: ['Kiribati', 'British Indian Ocean Territory'],
    colors: ['white', 'blue'],
    variants: LEVEL_UPRIGHT,
    build: (v) => ({
      field: { type: 'stripes', orientation: orientation(v), count: 6, colors: [0, 1], wave: { count: 4, depth: 0.07 } },
    }),
  },
  {
    id: 'pile-bicolor',
    term: 'Pile on a bicolor',
    explanation: 'A long triangle between two colors.',
    examples: ['Eritrea'],
    colors: ['green', 'black', 'yellow'],
    variants: [
      { id: 'hoist', term: 'From the hoist', explanation: 'Narrows toward the free end.' },
      { id: 'fly', term: 'From the fly', explanation: 'Narrows toward the pole.' },
    ],
    build: (v) => ({
      field: { type: 'stripes', orientation: 'horizontal', count: 2, colors: [0, 1] },
      overlays: [{ id: 'pile', type: 'pile', from: v === 'fly' ? 'fly' : 'hoist', length: 1, base: 1, color: 2 }],
    }),
  },
  {
    id: 'disc',
    term: 'Disc',
    explanation: 'One color with a single circle. Heralds say roundel.',
    examples: ['Japan', 'Palau'],
    colors: ['white', 'red'],
    variants: [
      { id: 'centered', term: 'Centered', explanation: 'In the middle of the flag.' },
      { id: 'toward-hoist', term: 'Toward the hoist', explanation: 'A little nearer the pole, so that it looks centered in the wind.' },
    ],
    build: (v) => ({
      field: { type: 'plain', colors: [0] },
      charges: [
        { id: 'disc', charge: 'disc', x: v === 'toward-hoist' ? 0.45 : 0.5, y: 0.5, size: 0.6, rotation: 0, arrangement: { type: 'single' }, colors: [1] },
      ],
    }),
  },
  {
    id: 'saltire-per-saltire',
    term: 'Saltire on a per-saltire field',
    explanation: 'A diagonal cross between four colored triangles.',
    examples: ['Jamaica', 'Burundi'],
    colors: ['blue', 'red', 'blue', 'red', 'white'],
    build: () => ({
      field: { type: 'per-saltire', colors: [0, 1, 2, 3] },
      overlays: [{ id: 'saltire', type: 'saltire', width: 0.18, color: 4 }],
    }),
  },
];

const HEX = /^#[0-9a-f]{6}$/i;

function create(preset: Preset, colors: readonly string[] = [], options: CreateOptions = {}): FlagDoc {
  const variant = options.variant ?? preset.variants?.[0]?.id;
  const { field, overlays = [], charges = [] } = preset.build(variant);
  const doc = normalizePalette({
    v: CURRENT_VERSION,
    name: options.name ?? '',
    ratio: options.ratio ?? { h: 2, w: 3 },
    palette: preset.colors.map((id, i) => {
      const hex = colors[i];
      return hex !== undefined && HEX.test(hex) ? hex : getSwatch(id).hex;
    }),
    field,
    overlays,
    charges,
  });
  const edging = options.edging ?? (colors.length || !preset.edging ? undefined : getSwatch(preset.edging).hex);
  return edging !== undefined && HEX.test(edging) && overlays[0] ? setFimbriation(doc, overlays[0].id, { hex: edging }) : doc;
}

/** All layouts. The editor groups them its own way. */
export const LAYOUTS: readonly Layout[] = PRESETS.map((p) => ({
  id: p.id,
  term: p.term,
  explanation: p.explanation,
  examples: p.examples,
  variants: p.variants ?? [],
  parts: listParts(create(p, p.colors.map((id) => getSwatch(id).hex))),
  ...(p.edging ? { edging: { overlayId: p.build(undefined).overlays![0]!.id, hex: getSwatch(p.edging).hex } } : {}),
  create: (colors, options) => create(p, colors, options),
}));

const byId = new Map(LAYOUTS.map((l) => [l.id, l]));
export const getLayout = (id: LayoutId): Layout => byId.get(id)!;

/** Shorthand for `getLayout(id).create(colors, options)`. */
export const createFromLayout = (id: LayoutId, colors?: readonly string[], options?: CreateOptions): FlagDoc =>
  getLayout(id).create(colors, options);

/**
 * Name the layout a document uses, whatever made it (a share link, a fixture). Judged on
 * structure only. Null when it combines overlays in a way that no single layout covers.
 */
export function detectLayout(doc: FlagDoc): LayoutId | null {
  doc = withoutHidden(doc);
  const { field } = doc;
  const overlays = doc.overlays.filter((o) => o.type === 'canton' || o.region === undefined);
  const types = new Set(overlays.map((o) => o.type));
  if (types.has('pall')) types.delete('hoist-triangle');
  if (types.size === 2 && types.has('cross') && types.has('saltire')) return 'cross-saltire';
  if (types.size > 1) return null;
  const [type] = types;

  switch (type) {
    case undefined:
      break;
    case 'canton':
      if (field.type !== 'stripes') return 'canton';
      return field.count === 2 ? 'bicolor-canton' : 'stripes-canton';
    case 'bend':
      return field.type === 'diagonal' ? 'diagonal-triband' : 'bend';
    case 'cross':
      return field.type === 'quartered' ? 'cross-quarters' : 'centered-cross';
    case 'saltire':
      return field.type === 'per-saltire' ? 'saltire-per-saltire' : 'saltire';
    case 'pile':
      return field.type === 'stripes' ? 'pile-bicolor' : 'pile';
    case 'hoist-triangle':
      return field.type === 'stripes' && field.count > 2 ? 'hoist-triangle-stripes' : 'hoist-triangle';
    case 'fess':
      return field.type === 'plain' ? 'spanish-fess' : null;
    case 'pale':
      return field.type === 'plain' ? 'canadian-pale' : null;
    case 'hoist-band':
      return overlays.some((o) => o.type === 'hoist-band' && o.serration)
        ? 'serrated-hoist-band'
        : field.type === 'stripes' && field.count > 2 ? 'hoist-band-stripes' : 'hoist-band';
    default:
      return type;
  }

  switch (field.type) {
    case 'plain':
      return isLoneDisc(doc.charges[0]) ? 'disc' : doc.charges.length ? 'plain-charge' : null;
    case 'stripes': {
      if (field.wave) return 'wavy-stripes';
      if (isEdgedTriband(field)) return 'fimbriated-triband';
      if (field.count === 2) return 'bicolor';
      if (field.count > 3) return 'multi-stripe';
      const [a, b, c] = field.weights ?? [1, 1, 1];
      const upright = field.orientation === 'vertical';
      if (a === c && b! >= a! * 1.5) return upright ? 'canadian-pale' : 'spanish-fess';
      return upright ? 'vertical-triband' : 'horizontal-triband';
    }
    default:
      return field.type;
  }
}
