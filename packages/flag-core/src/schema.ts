import { z } from 'zod';
import { getCharge } from './charges';

/** Schema version written by this build. Bump it together with a new entry in MIGRATIONS. */
export const CURRENT_VERSION = 1;

export const LIMITS = {
  nameLength: 60,
  paletteSize: 24,
  stripes: 24,
  overlays: 12,
  /** Charge groups (one entry of `charges`). */
  chargeGroups: 16,
  /** Copies within one group. */
  chargeCount: 50,
  /** Copies across the whole flag. */
  chargeTotal: 100,
  /** Widest and narrowest flag, as width divided by height. */
  aspect: { min: 0.5, max: 4 },
} as const;

/** Smallest and largest value of every measurement. The schema enforces these; editors can show them. */
export interface Range {
  min: number;
  max: number;
}
const range = (min: number, max: number): Range => ({ min, max });

const EXTENT = range(0.02, 1);
const THICKNESS = range(0.01, 0.7);
const SET_BACK = range(0.1, 0.9);
const ANYWHERE = range(0, 1);

/** By overlay type and property. */
export const OVERLAY_RANGES = {
  canton: { w: EXTENT, h: EXTENT },
  cross: { width: THICKNESS },
  'nordic-cross': { x: SET_BACK, width: THICKNESS },
  saltire: { width: THICKNESS },
  pall: { x: SET_BACK, width: THICKNESS },
  'hoist-triangle': { depth: EXTENT, base: EXTENT },
  chevron: { depth: EXTENT, width: THICKNESS },
  pile: { length: EXTENT, base: EXTENT },
  bend: { width: THICKNESS },
  border: { width: range(0.01, 0.45) },
  'hoist-band': { width: EXTENT },
  lozenge: { w: EXTENT, h: EXTENT },
  fess: { y: ANYWHERE, width: EXTENT },
  pale: { x: ANYWHERE, width: EXTENT },
} as const satisfies Record<string, Record<string, Range>>;

/** Everything measurable that is not an overlay's own property. */
export const RANGES = {
  fimbriation: range(0.002, 0.3),
  serration: { teeth: range(2, 30), depth: range(0.01, 0.5) },
  stripes: range(2, LIMITS.stripes),
  /** A weight only has to be above 0; anything under this is too thin to see. */
  stripeWeight: range(0.05, 100),
  checks: range(2, 24),
  rays: range(4, 32),
  charge: { x: ANYWHERE, y: ANYWHERE, size: range(0.01, 1.5), rotation: range(-360, 360) },
  arrangement: { count: range(2, LIMITS.chargeCount), spacing: range(0.01, 2), radius: range(0.01, 1), degrees: range(-360, 360) },
} as const;

const Hex = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, 'must be a color such as #CE1126')
  .toUpperCase();

/** Index into `palette`. */
const ColorRef = z.int().min(0).max(LIMITS.paletteSize - 1);
/** Selectable parts are addressed by these ids. "field" is reserved; dots separate sub-parts. */
const LayerId = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,39}$/, 'must be lower-case letters, digits and hyphens')
  .refine((s) => s !== 'field', 'must not be "field"');

const within = ({ min, max }: Range) => z.number().min(min).max(max);
const wholeWithin = ({ min, max }: Range) => z.int().min(min).max(max);
const Colors2 = z.tuple([ColorRef, ColorRef]);
const Colors4 = z.tuple([ColorRef, ColorRef, ColorRef, ColorRef]);
/** "bend" falls from the upper hoist to the lower fly; "bend-sinister" rises from the lower hoist. */
const Diagonal = z.enum(['bend', 'bend-sinister']);
const Side = z.enum(['hoist', 'fly', 'top', 'bottom']);

export const FieldSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('plain'), colors: z.tuple([ColorRef]) }),
  z.strictObject({
    type: z.literal('stripes'),
    /** The way the stripes run: "horizontal" stripes are level, "vertical" ones are upright. */
    orientation: z.enum(['horizontal', 'vertical']),
    count: wholeWithin(RANGES.stripes),
    /** Relative stripe widths, one per stripe. Equal when absent. */
    weights: z.array(z.number().positive().max(RANGES.stripeWeight.max)).optional(),
    /** From the top or hoist. Shorter than `count` means the colors repeat. */
    colors: z.array(ColorRef).min(1).max(LIMITS.stripes),
  }),
  /** Upper hoist, upper fly, lower hoist, lower fly. */
  z.strictObject({ type: z.literal('quartered'), colors: Colors4 }),
  /** Top, hoist, bottom, fly. */
  z.strictObject({ type: z.literal('per-saltire'), colors: Colors4 }),
  /** Upper part, lower part. */
  z.strictObject({ type: z.literal('diagonal'), direction: Diagonal, colors: Colors2 }),
  z.strictObject({
    type: z.literal('checky'),
    columns: wholeWithin(RANGES.checks),
    rows: wholeWithin(RANGES.checks),
    /** The first color takes the upper hoist corner. */
    colors: Colors2,
  }),
  z.strictObject({
    type: z.literal('gyronny'),
    /** Number of wedges, clockwise from the top center. Eight gives the classic form. */
    rays: wholeWithin(RANGES.rays).multipleOf(2),
    colors: Colors2,
  }),
]);

const Fimbriation = z.strictObject({
  color: ColorRef,
  /** Edging width on each side, in heights of the region. */
  width: within(RANGES.fimbriation),
});

/** Present and true when a part is kept in the document but not drawn. See `withoutHidden`. */
const hidden = z.literal(true).optional();

const base = {
  id: LayerId,
  color: ColorRef,
  fimbriation: Fimbriation.optional(),
  hidden,
};
const common = {
  ...base,
  /** Id of an earlier canton. The overlay is then drawn inside that canton, not on the whole flag. */
  region: LayerId.optional(),
};
/** The ranges of one overlay type, as schema properties. */
const sizes = <T extends OverlayName>(type: T) =>
  Object.fromEntries(Object.entries(OVERLAY_RANGES[type]).map(([prop, r]) => [prop, within(r)])) as Record<
    keyof (typeof OVERLAY_RANGES)[T],
    z.ZodNumber
  >;
type OverlayName = keyof typeof OVERLAY_RANGES;

export const OverlaySchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('canton'), ...base, ...sizes('canton') }),
  z.strictObject({ type: z.literal('cross'), ...common, ...sizes('cross') }),
  /** `x` is the center of the upright, as a fraction of the width. */
  z.strictObject({ type: z.literal('nordic-cross'), ...common, ...sizes('nordic-cross') }),
  z.strictObject({ type: z.literal('saltire'), ...common, ...sizes('saltire') }),
  /** `x` is where the arms meet, as a fraction of the width. */
  z.strictObject({ type: z.literal('pall'), ...common, ...sizes('pall') }),
  /** `depth` along the width; `base` along the hoist. */
  z.strictObject({ type: z.literal('hoist-triangle'), ...common, ...sizes('hoist-triangle') }),
  /** `from` is the side the arms start on; the point faces away from it. `depth` reaches to the outer point. */
  z.strictObject({ type: z.literal('chevron'), ...common, from: Side, ...sizes('chevron') }),
  z.strictObject({ type: z.literal('pile'), ...common, from: Side, ...sizes('pile') }),
  z.strictObject({ type: z.literal('bend'), ...common, direction: Diagonal, ...sizes('bend') }),
  z.strictObject({ type: z.literal('border'), ...common, ...sizes('border') }),
  z.strictObject({
    type: z.literal('hoist-band'),
    ...common,
    /** Fraction of the width, measured to the tips when serrated. */
    ...sizes('hoist-band'),
    /** A zigzag edge. `depth` is the length of the teeth, as a fraction of the flag's width. */
    serration: z.strictObject({ teeth: wholeWithin(RANGES.serration.teeth), depth: within(RANGES.serration.depth) }).optional(),
  }),
  /** `w` and `h` are the full diagonals. */
  z.strictObject({ type: z.literal('lozenge'), ...common, ...sizes('lozenge') }),
  /** `y` is the center line; `width` a fraction of the height. */
  z.strictObject({ type: z.literal('fess'), ...common, ...sizes('fess') }),
  /** `x` is the center line; `width` a fraction of the flag's width. */
  z.strictObject({ type: z.literal('pale'), ...common, ...sizes('pale') }),
]);

const copies = wholeWithin(RANGES.arrangement.count);
const degrees = within(RANGES.arrangement.degrees);
const radius = within(RANGES.arrangement.radius);
/** "upright" keeps every copy the same way up; "outward" turns each to point away from the center. */
const Orient = z.enum(['upright', 'outward']);

export const ArrangementSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('single') }),
  /** `spacing` between centers, in flag heights. `angle` 0 runs level, 90 runs downward. */
  z.strictObject({ type: z.literal('row'), count: copies, spacing: within(RANGES.arrangement.spacing), angle: degrees }),
  /** Evenly around a circle, starting at `start` degrees clockwise from the top. */
  z.strictObject({
    type: z.literal('ring'),
    count: copies,
    radius,
    start: degrees,
    orient: Orient,
  }),
  /** Evenly from `from` to `to`, degrees clockwise from the top, both ends included. */
  z.strictObject({
    type: z.literal('arc'),
    count: copies,
    radius,
    from: degrees,
    to: degrees,
    orient: Orient,
  }),
]);

export const ChargeSchema = z.strictObject({
  id: LayerId,
  /** Id in the charge library. */
  charge: z.string().refine((id) => getCharge(id) !== undefined, 'is not a known charge'),
  /** Center of the group, as fractions of the flag's width and height. */
  x: within(RANGES.charge.x),
  y: within(RANGES.charge.y),
  /** Edge length of the charge's unit grid (a star's or disc's full diameter), in flag heights. */
  size: within(RANGES.charge.size),
  /** Degrees clockwise, applied to each copy. */
  rotation: within(RANGES.charge.rotation),
  arrangement: ArrangementSchema,
  /** One color paints the whole charge; two paint its slots separately. */
  colors: z.array(ColorRef).min(1).max(2),
  hidden,
});

export const FlagDocSchema = z
  .strictObject({
    v: z.literal(CURRENT_VERSION),
    name: z.string().max(LIMITS.nameLength),
    /** Height to width, exactly as typed: 4:6 is not reduced to 2:3. */
    ratio: z.strictObject({ h: z.int().min(1).max(1000), w: z.int().min(1).max(1000) }),
    palette: z.array(Hex).min(1).max(LIMITS.paletteSize),
    field: FieldSchema,
    /** Painted in order over the field. */
    overlays: z.array(OverlaySchema).max(LIMITS.overlays),
    /** Painted in order over the overlays. */
    charges: z.array(ChargeSchema).max(LIMITS.chargeGroups),
  })
  .superRefine((doc, ctx) => {
    const fail = (path: PropertyKey[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    const aspect = doc.ratio.w / doc.ratio.h;
    if (aspect < LIMITS.aspect.min || aspect > LIMITS.aspect.max) fail(['ratio'], 'is too long or too tall');

    const checkColor = (index: number, path: PropertyKey[]) => {
      if (index >= doc.palette.length) fail(path, `points to color ${index}, which is not in the palette`);
    };
    const { field } = doc;
    field.colors.forEach((c, i) => checkColor(c, ['field', 'colors', i]));
    if (field.type === 'stripes') {
      if (field.colors.length > field.count) fail(['field', 'colors'], 'has more colors than stripes');
      if (field.weights && field.weights.length !== field.count) {
        fail(['field', 'weights'], 'must have one weight per stripe');
      }
    }

    const ids = new Set<string>();
    const cantons = new Set<string>();
    const checkId = (id: string, path: PropertyKey[]) => {
      if (ids.has(id)) fail(path, `repeats the id "${id}"`);
      ids.add(id);
    };
    doc.overlays.forEach((o, i) => {
      checkId(o.id, ['overlays', i, 'id']);
      checkColor(o.color, ['overlays', i, 'color']);
      if (o.fimbriation) checkColor(o.fimbriation.color, ['overlays', i, 'fimbriation', 'color']);
      if (o.type === 'canton') cantons.add(o.id);
      else if (o.region !== undefined && !cantons.has(o.region)) {
        fail(['overlays', i, 'region'], `must name an earlier canton, not "${o.region}"`);
      }
      if (o.type === 'hoist-band' && o.serration && o.serration.depth > o.width) {
        fail(['overlays', i, 'serration', 'depth'], 'must not exceed the width of the band');
      }
    });
    let total = 0;
    doc.charges.forEach((c, i) => {
      checkId(c.id, ['charges', i, 'id']);
      c.colors.forEach((ref, k) => checkColor(ref, ['charges', i, 'colors', k]));
      const slots = getCharge(c.charge)?.slots.length ?? c.colors.length;
      if (c.colors.length > slots) fail(['charges', i, 'colors'], 'has more colors than the charge has slots');
      total += c.arrangement.type === 'single' ? 1 : c.arrangement.count;
    });
    if (total > LIMITS.chargeTotal) fail(['charges'], `has more than ${LIMITS.chargeTotal} symbols in total`);
  });

export type FlagDoc = z.infer<typeof FlagDocSchema>;
export type Field = FlagDoc['field'];
export type FieldType = Field['type'];
export type Overlay = FlagDoc['overlays'][number];
export type OverlayType = Overlay['type'];
export type Fimbriation = NonNullable<Overlay['fimbriation']>;
export type Charge = FlagDoc['charges'][number];
export type Arrangement = Charge['arrangement'];
export type DiagonalDirection = z.infer<typeof Diagonal>;
