/**
 * The shape of a flag in the wind, from hanging limp to a storm, as a grid of points. Everything is in
 * flag heights: x runs from the pole to the fly, y is up from the upper hoist corner, z is toward the viewer.
 *
 * Each level thread is a line that changes heading as it goes and never changes length. A little heading makes
 * waves; more than a right angle makes cloth that folds back over itself, which is a limp flag. So one formula
 * covers every wind, it cannot stretch, and there is nothing to settle and nothing to go unstable.
 */

export const COLUMNS = 64;
const ROWS = 21;
const ACROSS = COLUMNS + 1;
const DOWN = ROWS + 1;
const TAU = Math.PI * 2;

export interface Mesh {
  position: Float32Array;
  uv: Float32Array;
  /** Brightness of each point, from the front and from the back. 1 is the color as chosen. */
  shade: Float32Array;
  index: Uint16Array;
}

export interface Cloth extends Mesh {
  readonly aspect: number;
  /** Heading of the thread at each point, in radians. 0 is straight away from the pole. */
  readonly heading: Float32Array;
}

/** A moment. The phases only ever grow, so that a change of wind never makes the cloth jump. */
export interface Moment {
  /** 0 (none) to about 10.6. */
  wind: number;
  /** Radians of the waves, of the quick flutter at the fly, and of the slow sway of a hanging flag. */
  wave: number;
  flutter: number;
  sway: number;
}

/** What the wind does, at the forces in the first column. Tuned by eye and by measuring. */
// prettier-ignore
const TABLE: ReadonlyArray<readonly number[]> = [
  // force, fold at the top and at the hem (radians), waves per 1.5 heights, lean, fall, swag, flutter, curl
  [ 0,      1.98, 1.84,  3.7,  0.13, 0.49, 1.00, 0.00, 0.00],
  [ 1,      1.68, 1.66,  3.3,  0.22, 0.40, 0.90, 0.02, 0.10],
  [ 2,      1.26, 1.42,  2.6,  0.36, 0.30, 0.60, 0.03, 0.40],
  [ 3,      0.88, 1.02,  2.1,  0.40, 0.24, 0.30, 0.05, 0.75],
  [ 4,      0.68, 0.74,  1.85, 0.38, 0.17, 0.10, 0.08, 1.30],
  [ 6,      0.66, 0.70,  2.4,  0.30, 0.14, 0.00, 0.22, 1.30],
  [ 8,      0.68, 0.70,  3.2,  0.24, 0.12, 0.00, 0.42, 1.30],
  [11,      0.70, 0.72,  5.0,  0.18, 0.11, 0.00, 0.54, 1.42],
];

const settings = (wind: number, column: number): number => {
  let i = 1;
  while (i < TABLE.length - 1 && TABLE[i]![0]! < wind) i++;
  const [a, b] = [TABLE[i - 1]!, TABLE[i]!];
  const t = Math.min(1, Math.max(0, (wind - a[0]!) / (b[0]! - a[0]!)));
  return a[column]! + (b[column]! - a[column]!) * t;
};

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A flag longer than 2:3 falls further and folds more often, but not in proportion. */
export const fallOf = (wind: number, aspect: number): number => settings(wind, 5) * (aspect / 1.5) ** (aspect < 1.5 ? 0.9 : 0.6);

export function createCloth(aspect: number): Cloth {
  const count = ACROSS * DOWN;
  const uv = new Float32Array(count * 2);
  const index = new Uint16Array(COLUMNS * ROWS * 6);
  let n = 0;
  for (let r = 0; r < DOWN; r++) {
    for (let c = 0; c < ACROSS; c++) {
      const p = r * ACROSS + c;
      uv[p * 2] = c / COLUMNS;
      uv[p * 2 + 1] = r / ROWS;
      if (c < COLUMNS && r < ROWS) {
        for (const corner of [p, p + ACROSS, p + 1, p + 1, p + ACROSS, p + ACROSS + 1]) index[n++] = corner;
      }
    }
  }
  return { aspect, position: new Float32Array(count * 3), uv, index, shade: new Float32Array(count * 2), heading: new Float32Array(count) };
}

/** Move the points of the cloth to where they are at this moment. */
export function shapeCloth(cloth: Cloth, { wind, wave, flutter, sway }: Moment): void {
  const { aspect, position: p, heading } = cloth;
  const long = aspect / 1.5;
  const top = settings(wind, 1);
  const hem = settings(wind, 2);
  const limp = smooth(3.2, 0.6, wind);
  // Waves keep their length on a longer flag, so there are more of them; pleats also get a little wider.
  const k = ((TAU * settings(wind, 3)) / 1.5) * long ** (-0.3 * limp);
  const lean = settings(wind, 4);
  const fall = fallOf(wind, aspect);
  const swag = settings(wind, 6);
  const ripple = settings(wind, 7);
  const curl = settings(wind, 8);
  // A long flag bends enough without it, and its upper corner would hook.
  const belly = (0.45 + 0.2 * smooth(1.5, 1, aspect)) * smooth(2.2, 1.5, aspect);
  const ds = aspect / COLUMNS;
  const dv = 1 / ROWS;

  for (let r = 0; r < DOWN; r++) {
    const v = r / ROWS;
    const corner = (2 * v - 1) ** 2;
    for (let c = 0; c < ACROSS; c++) {
      const s = c * ds;
      const q = c / COLUMNS;
      // Nothing moves at the pole. Wind builds the waves up toward the fly; a limp flag gathers at once.
      const windy = 0.25 * smooth(0, 0.2, q) + 0.75 * smooth(0, 0.85, q);
      const ramp = windy + (smooth(0, 0.09, q) - windy) * limp;
      const at = k * (s + lean * v) - wave - 0.9 * corner * (1 - limp);
      const main = Math.sin(at + 0.55 * Math.sin(1.9 * s - 0.8 * v + 0.6) * (0.4 + limp));
      const second = Math.sin(1.63 * k * (s - 0.5 * lean * v) - 0.83 * wave + 1.1);
      heading[r * ACROSS + c] =
        ramp * (top + (hem - top) * v) * (main * (1 - 0.18 * (1 - limp)) + (0.3 - 0.14 * limp) * second) +
        ripple * smooth(0.3, 1, q) * Math.sin(19 * s + 4 * v - flutter) +
        // The two free corners flick, the upper one a quarter of a wave ahead. As they come straight, the edge
        // between them bends one way or both, so that it is never a ruled line for long.
        curl *
          smooth(0.45, 1, q) *
          (corner * Math.sin(k * s - wave + 1.5 - 1.57 * v) +
            0.5 * Math.sin(TAU * v) * Math.cos(k * s - wave + 0.7) +
            belly * Math.sin(Math.PI * v) * Math.sin(k * s - wave + 0.7)) +
        limp * 0.14 * smooth(0, 0.3, q) * Math.sin(sway - 0.7 * v);
    }
  }

  // Height first as if the cloth were flat, then twice more: the slope of a thread takes from its reach, and
  // its sideways lean takes from its height.
  for (let pass = 0; pass < 3; pass++) {
    for (let c = 0; c < ACROSS; c++) {
      const q = c / COLUMNS;
      let y = -fall * (swag * (1 - Math.max(0, 1 - q / 0.62) ** 1.6) + (1 - swag) * q ** 1.6);
      for (let r = 0; r < DOWN; r++) {
        const i = (r * ACROSS + c) * 3;
        if (r) {
          const x = p[i]! - p[i - ACROSS * 3]!;
          const z = p[i + 2]! - p[i - ACROSS * 3 + 2]!;
          y -= pass ? Math.sqrt(Math.max(0.2 * dv * dv, dv * dv - x * x - z * z)) : dv;
        }
        p[i + 1] = y;
      }
    }
    for (let r = 0; r < DOWN; r++) {
      let x = 0;
      let z = 0;
      for (let c = 0; c < ACROSS; c++) {
        const n = r * ACROSS + c;
        if (c) {
          const drop = p[n * 3 + 1]! - p[n * 3 - 2]!;
          const reach = Math.sqrt(Math.max(0.04 * ds * ds, ds * ds - drop * drop));
          const angle = (heading[n]! + heading[n - 1]!) / 2;
          x += reach * Math.cos(angle);
          z += reach * Math.sin(angle);
        }
        p[n * 3] = x;
        p[n * 3 + 2] = z;
      }
    }
  }
}

/** From the pole's side of the picture and a little above, whichever side that is. */
const LIGHT = [0.79, 0.3, 0.53] as const;

/**
 * Light the cloth as seen after a turn of `turn` radians about the pole. The color as chosen is close to 1,
 * so that a fold changes how bright a color is and nothing else.
 */
export function lightCloth({ position: p, heading, shade, aspect }: Cloth, turn: number): void {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const lx = -LIGHT[0] * cos;
  const face = cos >= 0 ? 0 : 1;
  const flat = Math.abs(sin) * LIGHT[0] * Math.abs(cos) + Math.abs(cos) * LIGHT[2];
  const bend = COLUMNS / aspect / 40;
  for (let r = 0; r < DOWN; r++) {
    for (let c = 0; c < ACROSS; c++) {
      const n = r * ACROSS + c;
      const a = (c ? n - 1 : n) * 3;
      const b = (c < COLUMNS ? n + 1 : n) * 3;
      const u = (r ? n - ACROSS : n) * 3;
      const d = (r < ROWS ? n + ACROSS : n) * 3;
      const [ax, ay, az] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
      const [ux, uy, uz] = [p[u]! - p[d]!, p[u + 1]! - p[d + 1]!, p[u + 2]! - p[d + 2]!];
      const x = ay * uz - az * uy;
      const y = az * ux - ax * uz;
      const z = ax * uy - ay * ux;
      const size = Math.hypot(x, y, z) || 1;
      const lit = ((x * cos + z * sin) * lx + y * LIGHT[1] + (z * cos - x * sin) * LIGHT[2]) / size;
      // The bottom of a fold sees less of the sky than its crest.
      const hollow = (heading[c < COLUMNS ? n + 1 : n]! - heading[c ? n - 1 : n]!) * bend;
      for (let side = 0; side < 2; side++) {
        const sign = side ? -1 : 1;
        const over = sign * lit - flat;
        const value = 0.965 + (over > 0 ? 0.12 * over : 0.4 * (Math.exp(2.1 * over) - 1)) - 0.08 * Math.max(0, sign * hollow);
        shade[n * 2 + side] = Math.max(0.5, Math.min(1.03, value)) * (side === face ? 1 : 0.85);
      }
      // Where the cloth is seen edge on, a sliver of its other side can show. Give both the same light there, and
      // not too little of it, or the rim of a fold turns into a dark hairline.
      const toward = (z * cos - x * sin) / size;
      const near = toward >= 0 ? 0 : 1;
      const open = smooth(0.05, 0.3, Math.abs(toward));
      const [seen, hidden] = [shade[n * 2 + near]!, shade[n * 2 + 1 - near]!];
      const rim = seen + (Math.max(seen, 0.74) - seen) * (1 - open);
      shade[n * 2 + near] = rim;
      shade[n * 2 + 1 - near] = rim + (hidden - rim) * open;
    }
  }
}
