// Kept apart from the schema, so that code which only needs a number does not bring in the validator.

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
  'hoist-trapezoid': { depth: EXTENT, base: EXTENT, end: EXTENT },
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
  /** Waves along each edge between two stripes, and how far they swing from crest to trough. */
  wave: { count: range(1, 24), depth: range(0.005, 0.3) },
  /** Rays that fan out from a corner. */
  cornerRays: range(2, 12),
  checks: range(2, 24),
  rays: range(4, 32),
  charge: { x: ANYWHERE, y: ANYWHERE, size: range(0.01, 1.5), rotation: range(-360, 360) },
  arrangement: { count: range(2, LIMITS.chargeCount), spacing: range(0.01, 2), radius: range(0.01, 1), degrees: range(-360, 360) },
} as const;
