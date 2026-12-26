import { flagBox } from '../geometry';
import { shapes, type Shape } from '../render';
import type { FlagDoc } from '../schema';

export interface Raster {
  w: number;
  h: number;
  /** Row by row, an index into `colors` for each cell. */
  cells: Uint8Array;
  colors: string[];
}

type Segment = [x0: number, y0: number, x1: number, y1: number];
const CURVE_STEPS = 8;

/** Path data (absolute M, L, C, Z) as straight segments, each subpath closed. */
function flatten(d: string): Segment[] {
  const out: Segment[] = [];
  let [x, y, startX, startY] = [0, 0, 0, 0];
  const line = (nx: number, ny: number) => {
    if (ny !== y) out.push([x, y, nx, ny]);
    [x, y] = [nx, ny];
  };
  for (const [, cmd, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (args!.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    if (cmd === 'M' || cmd === 'Z') line(startX, startY);
    if (cmd === 'M') [x, y, startX, startY] = [n[0]!, n[1]!, n[0]!, n[1]!];
    if (cmd === 'L' || cmd === 'M') {
      for (let i = cmd === 'M' ? 2 : 0; i + 1 < n.length; i += 2) line(n[i]!, n[i + 1]!);
    }
    if (cmd === 'C') {
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [ax, ay] = [x, y];
        const [bx, by, cx, cy, dx, dy] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        for (let s = 1; s <= CURVE_STEPS; s++) {
          const t = s / CURVE_STEPS;
          const u = 1 - t;
          line(
            u * u * u * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t * t * t * dx,
            u * u * u * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t * t * t * dy,
          );
        }
      }
    }
  }
  line(startX, startY);
  return out;
}

/** Call `paint` for every cell whose center is inside the path (nonzero rule). */
function fillPath(d: string, w: number, h: number, sx: number, sy: number, paint: (cell: number) => void): void {
  const segments = flatten(d);
  for (let row = 0; row < h; row++) {
    const y = (row + 0.5) * sy;
    const hits: Array<[x: number, dir: number]> = [];
    for (const [x0, y0, x1, y1] of segments) {
      if (y0 <= y === y1 <= y) continue;
      hits.push([x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    let winding = 0;
    for (let i = 0; i + 1 < hits.length; i++) {
      winding += hits[i]![1];
      if (!winding) continue;
      const from = Math.max(0, Math.ceil(hits[i]![0] / sx - 0.5));
      const to = Math.min(w, Math.ceil(hits[i + 1]![0] / sx - 0.5));
      for (let col = from; col < to; col++) paint(row * w + col);
    }
  }
}

/** The painted flag as a grid of `w` by `h` cells. Aspect is not kept: cells stretch with the flag. */
export function rasterize(doc: FlagDoc, w: number, h: number): Raster {
  const box = flagBox(doc);
  const colors: string[] = [];
  const cells = new Uint8Array(w * h);
  for (const s of shapes(doc)) {
    let index = colors.indexOf(s.fill);
    if (index < 0) index = colors.push(s.fill) - 1;
    fillPath(s.d, w, h, box.w / w, box.h / h, (cell) => (cells[cell] = index));
  }
  return { w, h, cells, colors };
}

const outlines = new WeakMap<Shape, Segment[]>();

/** Whether a point (in shape coordinates) lies inside a shape. */
export function contains(shape: Shape, x: number, y: number): boolean {
  let segments = outlines.get(shape);
  if (!segments) outlines.set(shape, (segments = flatten(shape.d)));
  let winding = 0;
  for (const [x0, y0, x1, y1] of segments) {
    if (y0 <= y === y1 <= y) continue;
    if (x0 + ((y - y0) / (y1 - y0)) * (x1 - x0) > x) winding += y1 > y0 ? 1 : -1;
  }
  return winding !== 0;
}
