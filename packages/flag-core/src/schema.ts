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

const fraction = (min: number, max: number) => z.number().min(min).max(max);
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
    count: z.int().min(2).max(LIMITS.stripes),
    /** Relative stripe widths, one per stripe. Equal when absent. */
    weights: z.array(z.number().positive().max(100)).optional(),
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
    columns: z.int().min(2).max(24),
    rows: z.int().min(2).max(24),
    /** The first color takes the upper hoist corner. */
    colors: Colors2,
  }),
  z.strictObject({
    type: z.literal('gyronny'),
    /** Number of wedges, clockwise from the top center. Eight gives the classic form. */
    rays: z.int().min(4).max(32).multipleOf(2),
    colors: Colors2,
  }),
]);

const Fimbriation = z.strictObject({
  color: ColorRef,
  /** Edging width on each side, in heights of the region. */
  width: fraction(0.002, 0.3),
});

const base = {
  id: LayerId,
  color: ColorRef,
  fimbriation: Fimbriation.optional(),
};
const common = {
  ...base,
  /** Id of an earlier canton. The overlay is then drawn inside that canton, not on the whole flag. */
  region: LayerId.optional(),
};
/** Thickness, in heights of the region. */
const thickness = fraction(0.01, 0.7);
/** Extent, as a fraction of the region's width or height, whichever it runs along. */
const extent = fraction(0.02, 1);

export const OverlaySchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('canton'), ...base, w: extent, h: extent }),
  z.strictObject({ type: z.literal('cross'), ...common, width: thickness }),
  /** `x` is the center of the upright, as a fraction of the width. */
  z.strictObject({ type: z.literal('nordic-cross'), ...common, x: fraction(0.1, 0.9), width: thickness }),
  z.strictObject({ type: z.literal('saltire'), ...common, width: thickness }),
  /** `x` is where the arms meet, as a fraction of the width. */
  z.strictObject({ type: z.literal('pall'), ...common, x: fraction(0.1, 0.9), width: thickness }),
  /** `depth` along the width; `base` along the hoist. */
  z.strictObject({ type: z.literal('hoist-triangle'), ...common, depth: extent, base: extent }),
  /** `from` is the side the arms start on; the point faces away from it. `depth` reaches to the outer point. */
  z.strictObject({ type: z.literal('chevron'), ...common, from: Side, depth: extent, width: thickness }),
  z.strictObject({ type: z.literal('pile'), ...common, from: Side, length: extent, base: extent }),
  z.strictObject({ type: z.literal('bend'), ...common, direction: Diagonal, width: thickness }),
  z.strictObject({ type: z.literal('border'), ...common, width: fraction(0.01, 0.45) }),
  z.strictObject({
    type: z.literal('hoist-band'),
    ...common,
    /** Fraction of the width, measured to the tips when serrated. */
    width: extent,
    /** A zigzag edge. `depth` is the length of the teeth, as a fraction of the flag's width. */
    serration: z.strictObject({ teeth: z.int().min(2).max(30), depth: fraction(0.01, 0.5) }).optional(),
  }),
  /** `w` and `h` are the full diagonals. */
  z.strictObject({ type: z.literal('lozenge'), ...common, w: extent, h: extent }),
  /** `y` is the center line; `width` a fraction of the height. */
  z.strictObject({ type: z.literal('fess'), ...common, y: fraction(0, 1), width: extent }),
  /** `x` is the center line; `width` a fraction of the flag's width. */
  z.strictObject({ type: z.literal('pale'), ...common, x: fraction(0, 1), width: extent }),
]);

const copies = z.int().min(2).max(LIMITS.chargeCount);
const degrees = fraction(-360, 360);
/** "upright" keeps every copy the same way up; "outward" turns each to point away from the center. */
const Orient = z.enum(['upright', 'outward']);

export const ArrangementSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('single') }),
  /** `spacing` between centers, in flag heights. `angle` 0 runs level, 90 runs downward. */
  z.strictObject({ type: z.literal('row'), count: copies, spacing: fraction(0.01, 2), angle: degrees }),
  /** Evenly around a circle, starting at `start` degrees clockwise from the top. */
  z.strictObject({
    type: z.literal('ring'),
    count: copies,
    radius: fraction(0.01, 1),
    start: degrees,
    orient: Orient,
  }),
  /** Evenly from `from` to `to`, degrees clockwise from the top, both ends included. */
  z.strictObject({
    type: z.literal('arc'),
    count: copies,
    radius: fraction(0.01, 1),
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
  x: fraction(0, 1),
  y: fraction(0, 1),
  /** Edge length of the charge's unit grid (a star's or disc's full diameter), in flag heights. */
  size: fraction(0.01, 1.5),
  /** Degrees clockwise, applied to each copy. */
  rotation: degrees,
  arrangement: ArrangementSchema,
  /** One color paints the whole charge; two paint its slots separately. */
  colors: z.array(ColorRef).min(1).max(2),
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
