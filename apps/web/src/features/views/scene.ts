import { fallOf, type Mesh } from './cloth';

/**
 * What stands in the picture besides the cloth, and where the viewer stands. Shared by the 3D view and the
 * still drawing, so that one can take the place of the other without anything moving.
 */

/** Turn about the pole, in radians: a little off square, so that waves show at the edges. */
export const FRONT = -0.29;
/** The same from behind, by way of the pole: the fly swings past at the back. */
export const BEHIND = Math.PI + 0.29;

/** Gap between pole and cloth. */
const GAP = 0.02;
const RADIUS = 0.014;
const FINIAL = 0.025;
const POLE_X = -GAP - RADIUS;
const AIR = 0.08;
/** From the top of the picture down to the top of the cloth. */
const HEAD = AIR + FINIAL * 2 + 0.04;
const FLOOR = -6;

/** Points around an upright or level axis, given as [distance from the axis, distance along it]. */
function lathe(profile: ReadonlyArray<readonly [number, number]>, x: number, y: number, level: boolean) {
  const sides = 14;
  const points: number[] = [];
  const index: number[] = [];
  profile.forEach(([r, along], i) => {
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const [u, w] = [r * Math.cos(a), r * Math.sin(a)];
      points.push(x + (level ? along : u), y + (level ? u : along), w);
      if (i && k) {
        const n = i * (sides + 1) + k;
        index.push(n, n - 1, n - sides - 1, n - 1, n - sides - 2, n - sides - 1);
      }
    }
  });
  return { points, index };
}

export interface Pole extends Mesh {
  readonly normal: Float32Array;
}

/** Pole, finial and the two toggles that hold the cloth. */
export function createPole(): Pole {
  const ball = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * Math.PI * 0.86;
    return [FINIAL * Math.sin(a), 0.04 + FINIAL + FINIAL * Math.cos(a)] as const;
  });
  const parts = [
    lathe([...ball, [RADIUS, 0.04], [RADIUS, FLOOR]], POLE_X, 0, false),
    ...[-0.012, -0.988].map((y) => lathe([[0.007, 0], [0.007, GAP + RADIUS + 0.008], [0, GAP + RADIUS + 0.008]], POLE_X, y, true)),
  ];
  const position: number[] = [];
  const index: number[] = [];
  for (const part of parts) {
    const from = position.length / 3;
    position.push(...part.points);
    index.push(...part.index.map((i) => i + from));
  }
  const count = position.length / 3;
  const normal = new Float32Array(count * 3);
  for (let n = 0; n < count; n++) {
    const [x, y, z] = position.slice(n * 3) as [number, number, number];
    const toggle = x > POLE_X + FINIAL + 0.001 || (y < 0.04 && Math.abs(x - POLE_X) > RADIUS + 0.001);
    const round = y > 0.04;
    const v = toggle ? [0, 0, 1] : [x - POLE_X, round ? y - 0.04 - FINIAL : 0, z];
    const size = Math.hypot(...v) || 1;
    v.forEach((value, i) => (normal[n * 3 + i] = value / size));
  }
  return { position: new Float32Array(position), index: new Uint16Array(index), normal, uv: new Float32Array(count * 2), shade: new Float32Array(count * 2) };
}

export function lightPole({ normal, shade }: Pole, turn: number): void {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const side = cos >= 0 ? -1 : 1;
  for (let n = 0; n * 2 < shade.length; n++) {
    const x = normal[n * 3]! * cos + normal[n * 3 + 2]! * sin;
    const lit = Math.max(0, x * side * 0.8 + normal[n * 3 + 1]! * 0.3 + 0.35);
    shade[n * 2] = shade[n * 2 + 1] = 0.72 + 0.32 * Math.min(1, lit);
  }
}

export interface Framing {
  /** Height of the picture, in flag heights. */
  readonly tall: number;
  /** Middle of the picture. */
  readonly x: number;
  readonly y: number;
}

/** The same at every wind, so that wind moves the cloth and never the camera. */
export function frameScene(aspect: number, width: number, height: number): Framing {
  const need = HEAD + 1 + Math.max(0.4, fallOf(1, aspect) + 0.03) + 0.06;
  const across = 0.93 * aspect + 0.06;
  const tall = Math.max(need, (across / 0.84) * (height / width));
  // Room to spare goes above and below in the proportion that keeps a flying flag near the middle.
  return { tall, x: 0.465 * aspect - 0.03, y: HEAD + (tall - need) * 0.42 - tall / 2 };
}

/**
 * The limp flag alone, as large as fits above `foot` pixels, with the pole at the left. Also says, in
 * pixels, how far down the hem ends and how far to the right the pole does.
 */
export function frameLimp(aspect: number, width: number, height: number, foot: number): Framing & { readonly hem: number; readonly pole: number } {
  const need = HEAD + 1.03 + fallOf(0, aspect);
  const scale = Math.min(width / (0.13 + 0.33 * aspect), (height - foot) / need);
  const tall = height / scale;
  return { tall, x: width / scale / 2 - 0.08, y: HEAD - tall / 2, hem: need * scale, pole: 0.09 * scale };
}

/** A long lens: about 24 degrees from top to bottom. */
const LENS = 4.7;
/** Looking up by about 6 degrees, the way a view camera does it: the pole stays upright. */
const RISE = 0.095;

/** Column-major matrix from flag heights to clip space. */
export function viewMatrix({ tall, x, y }: Framing, turn: number, width: number, height: number, out: Float32Array | number[] = new Float32Array(16)): Float32Array | number[] {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const away = (LENS * tall) / 2;
  const [near, far] = [away * 0.4, away * 1.8];
  const [sx, sy] = [(LENS * height) / width, LENS];
  // Depth z' = z cos - x sin, and w = away - z'.
  const [a, b] = [(far + near) / (far - near), (-2 * far * near) / (far - near)];
  const row = (cx: number, cy: number, cz: number, base: number) => [cx, cy, cz, base - cx * x - cy * y];
  const rows = [
    row(sx * cos, 0, sx * sin, 0),
    row(-RISE * sy * sin, sy, RISE * sy * cos, 0),
    row(a * sin, 0, -a * cos, a * away + b),
    row(sin, 0, -cos, away),
  ];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) out[c * 4 + r] = rows[r]![c]!;
  return out;
}
