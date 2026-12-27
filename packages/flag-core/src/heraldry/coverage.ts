import { flagBox } from '../geometry';
import { shapes } from '../render';
import type { FlagDoc } from '../schema';

/** What lies on, under and beside each part, read from a coarse picture of the flag. */
export interface Coverage {
  /** Layer ids in paint order. */
  ids: string[];
  /** Cells painted, whether or not they were covered later. */
  painted(id: string): number;
  /** Share (0 to 1) of `id` that was painted over `other` as the top layer at that moment. */
  over(id: string, other: string): number;
  /** Share (0 to 1) of the finished flag that shows this part. */
  area(id: string): number;
  /** Visible border between two parts in the finished flag, in cell edges. */
  contact(a: string, b: string): number;
}

/** Side of a cell in shape units; the flag is always 200 units high. */
const CELL = 2;
const CURVE_STEPS = 8;

type Edge = [x0: number, y0: number, x1: number, y1: number];

/** Straight edges of a path that uses only absolute M, L, C and Z. */
function edges(d: string): Edge[] {
  const out: Edge[] = [];
  let [x, y, sx, sy] = [0, 0, 0, 0];
  const to = (nx: number, ny: number) => {
    out.push([x, y, nx, ny]);
    [x, y] = [nx, ny];
  };
  for (const [, cmd, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (args!.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    if (cmd === 'M') {
      [x, y] = [n[0]!, n[1]!];
      [sx, sy] = [x, y];
      for (let i = 2; i + 1 < n.length; i += 2) to(n[i]!, n[i + 1]!);
    } else if (cmd === 'L') {
      for (let i = 0; i + 1 < n.length; i += 2) to(n[i]!, n[i + 1]!);
    } else if (cmd === 'C') {
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [ax, ay] = [x, y];
        const [bx, by, cx, cy, ex, ey] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        for (let k = 1; k <= CURVE_STEPS; k++) {
          const t = k / CURVE_STEPS;
          const u = 1 - t;
          const mix = (p: number, q: number, r: number, s: number) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s;
          to(mix(ax, bx, cx, ex), mix(ay, by, cy, ey));
        }
      }
    } else to(sx, sy);
  }
  return out;
}

/** Documents are never changed in place, so one picture serves the blazon, the description and the tips. */
const cache = new WeakMap<FlagDoc, Coverage>();

export function coverage(doc: FlagDoc): Coverage {
  const known = cache.get(doc) ?? measure(doc);
  cache.set(doc, known);
  return known;
}

function measure(doc: FlagDoc): Coverage {
  const box = flagBox(doc);
  const cols = Math.max(1, Math.round(box.w / CELL));
  const rows = Math.round(box.h / CELL);
  const [cw, ch] = [box.w / cols, box.h / rows];
  const list = shapes(doc);
  const n = list.length;
  const top = new Int16Array(cols * rows).fill(-1);
  const painted = new Float64Array(n);
  const over = new Float64Array(n * n);
  const contact = new Float64Array(n * n);

  list.forEach((shape, id) => {
    const all = edges(shape.d);
    for (let r = 0; r < rows; r++) {
      const y = (r + 0.5) * ch;
      const hits: Array<[x: number, dir: number]> = [];
      for (const [x0, y0, x1, y1] of all) {
        if (y0 <= y !== y1 <= y) hits.push([x0 + ((y - y0) * (x1 - x0)) / (y1 - y0), y1 > y0 ? 1 : -1]);
      }
      hits.sort((p, q) => p[0] - q[0]);
      let winding = 0;
      hits.forEach(([x, dir], i) => {
        winding += dir;
        const next = hits[i + 1];
        if (!winding || !next) return;
        const first = Math.max(0, Math.ceil(x / cw - 0.5));
        const last = Math.min(cols - 1, Math.ceil(next[0] / cw - 0.5) - 1);
        for (let c = first; c <= last; c++) {
          const at = r * cols + c;
          const below = top[at]!;
          if (below === id) continue;
          if (below >= 0) over[id * n + below]!++;
          painted[id]!++;
          top[at] = id;
        }
      });
    }
  });

  const touch = (p: number, q: number) => {
    const [a, b] = [top[p]!, top[q]!];
    if (a === b || a < 0 || b < 0) return;
    contact[a * n + b]!++;
    contact[b * n + a]!++;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const at = r * cols + c;
      if (c + 1 < cols) touch(at, at + 1);
      if (r + 1 < rows) touch(at, at + cols);
    }
  }

  const visible = new Float64Array(n);
  for (const id of top) if (id >= 0) visible[id]!++;

  const ids = list.map((s) => s.layerId);
  const index = new Map(ids.map((id, i) => [id, i]));
  const pair = (table: Float64Array, a: string, b: string) => {
    const [i, j] = [index.get(a), index.get(b)];
    return i === undefined || j === undefined ? 0 : table[i * n + j]!;
  };
  const size = (id: string) => painted[index.get(id) ?? -1] ?? 0;
  return {
    ids,
    painted: size,
    over: (a, b) => (size(a) ? pair(over, a, b) / size(a) : 0),
    area: (id) => (visible[index.get(id) ?? -1] ?? 0) / top.length,
    contact: (a, b) => pair(contact, a, b),
  };
}
