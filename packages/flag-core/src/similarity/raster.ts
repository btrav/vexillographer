import { FLAG_HEIGHT, flagBox } from '../geometry';
import { hexToOklab } from '../palette';
import { shapes } from '../render';
import type { FlagDoc } from '../schema';

/**
 * A small scanline rasterizer for the path data that `shapes` emits: absolute M, L, C and Z, filled
 * with the nonzero rule. No DOM and no canvas, so it runs anywhere the core runs.
 */

export const GRID_COLUMNS = 24;
export const GRID_ROWS = 16;
/** Sample points per cell, along each side. */
const SAMPLES = 3;
const CURVE_STEPS = 8;

/** Line segments of a path, as flat [x0, y0, x1, y1] runs. Curves are cut into short chords. */
export function flatten(d: string): number[] {
  const out: number[] = [];
  let [x, y, startX, startY] = [0, 0, 0, 0];
  const line = (x1: number, y1: number) => {
    out.push(x, y, x1, y1);
    x = x1;
    y = y1;
  };
  for (const [, command, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (args!.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    if (command === 'Z') {
      line(startX, startY);
    } else if (command === 'C') {
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [x0, y0] = [x, y];
        const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        for (let k = 1; k <= CURVE_STEPS; k++) {
          const t = k / CURVE_STEPS;
          const u = 1 - t;
          const [a, b, c, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          line(a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3);
        }
      }
    } else {
      for (let i = 0; i + 1 < n.length; i += 2) {
        if (command === 'M' && i === 0) {
          if (x !== startX || y !== startY) line(startX, startY);
          [x, y] = [startX, startY] = [n[0]!, n[1]!];
        } else {
          line(n[i]!, n[i + 1]!);
        }
      }
    }
  }
  return out;
}

/** Index of the top shape at every sample point, row by row. -1 where nothing is painted. */
export function sample(paths: readonly string[], width: number, height: number, columns: number, rows: number): Int16Array {
  const out = new Int16Array(columns * rows).fill(-1);
  paths.forEach((d, index) => {
    const segments = flatten(d);
    const crossings: Array<Array<[x: number, winding: number]>> = Array.from({ length: rows }, () => []);
    for (let i = 0; i < segments.length; i += 4) {
      const [x0, y0, x1, y1] = [segments[i]!, segments[i + 1]!, segments[i + 2]!, segments[i + 3]!];
      if (y0 === y1) continue;
      const [top, bottom] = y0 < y1 ? [y0, y1] : [y1, y0];
      // Sample row r lies at (r + 0.5) * height / rows. An edge owns its top end and not its bottom one.
      const first = Math.max(0, Math.ceil((top * rows) / height - 0.5));
      const last = Math.min(rows - 1, Math.ceil((bottom * rows) / height - 0.5) - 1);
      for (let r = first; r <= last; r++) {
        const y = ((r + 0.5) * height) / rows;
        crossings[r]!.push([x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
      }
    }
    crossings.forEach((row, r) => {
      row.sort((a, b) => a[0] - b[0]);
      let winding = 0;
      for (let i = 0; i + 1 < row.length; i++) {
        winding += row[i]![1];
        if (winding === 0) continue;
        const from = Math.max(0, Math.ceil((row[i]![0] * columns) / width - 0.5));
        const to = Math.min(columns, Math.ceil((row[i + 1]![0] * columns) / width - 0.5));
        if (to > from) out.fill(index, r * columns + from, r * columns + to);
      }
    });
  });
  return out;
}

export interface Signature {
  /** Average OKLab color of each cell, row by row from the upper hoist: L, a, b, L, a, b, ... */
  grid: Float32Array;
  /** Visible share of the flag per hex color, 0 to 1. */
  area: ReadonlyMap<string, number>;
}

/**
 * What the flag looks like from a distance: a coarse grid of colors. The flag is stretched to the grid,
 * so two flags that differ only in proportions have the same signature; the ratio is compared apart.
 */
export function signature(doc: FlagDoc): Signature {
  const painted = shapes(doc);
  const columns = GRID_COLUMNS * SAMPLES;
  const rows = GRID_ROWS * SAMPLES;
  const hits = sample(painted.map((s) => s.d), flagBox(doc).w, FLAG_HEIGHT, columns, rows);
  const labs = painted.map((s) => hexToOklab(s.fill));
  const grid = new Float32Array(GRID_COLUMNS * GRID_ROWS * 3);
  const counts = painted.map(() => 0);
  hits.forEach((hit, i) => {
    // The field covers the whole flag; rounding at an edge can still leave a point empty.
    const index = hit < 0 ? 0 : hit;
    counts[index]!++;
    const cell = Math.floor(Math.floor(i / columns) / SAMPLES) * GRID_COLUMNS + Math.floor((i % columns) / SAMPLES);
    const lab = labs[index]!;
    for (let k = 0; k < 3; k++) grid[cell * 3 + k]! += lab[k]! / (SAMPLES * SAMPLES);
  });
  const area = new Map<string, number>();
  painted.forEach((s, i) => {
    if (counts[i]) area.set(s.fill, (area.get(s.fill) ?? 0) + counts[i]! / hits.length);
  });
  return { grid, area };
}

export type Turn = 'none' | 'mirrored' | 'flipped';

/** The grid as seen from the other side ("mirrored": hoist and fly trade places) or upside down ("flipped"). */
export function turned(grid: Float32Array, turn: Turn): Float32Array {
  if (turn === 'none') return grid;
  const out = new Float32Array(grid.length);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLUMNS; c++) {
      const from = 3 * (turn === 'mirrored' ? r * GRID_COLUMNS + (GRID_COLUMNS - 1 - c) : (GRID_ROWS - 1 - r) * GRID_COLUMNS + c);
      const to = 3 * (r * GRID_COLUMNS + c);
      for (let k = 0; k < 3; k++) out[to + k] = grid[from + k]!;
    }
  }
  return out;
}

/** Mean color distance per cell. 0 is the same picture; two unrelated flags sit around 0.3. Infinity once it passes `limit`. */
export function gridDistance(a: Float32Array, b: Float32Array, limit = Infinity): number {
  const most = (limit * a.length) / 3;
  let sum = 0;
  for (let i = 0; i < a.length; i += 3) {
    const [l, m, n] = [a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!];
    // Not Math.hypot: this runs several hundred thousand times per query, and hypot is many times slower.
    sum += Math.sqrt(l * l + m * m + n * n);
    if (sum > most) return Infinity;
  }
  return (sum * 3) / a.length;
}
