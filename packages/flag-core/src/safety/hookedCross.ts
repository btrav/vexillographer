import type { FlagDoc } from '../schema';
import { checkCharges } from './charges';
import { rasterize } from './raster';

/**
 * The charge library has no swastika and must never gain one. A patient person can still lay one out
 * from squares, so this looks for the outline in the painted flag: any single-color patch of that
 * shape, in any color, at any angle, in either direction. It is a detection mask, not artwork.
 */

/** Finest useful detail, and still quick enough to run on every edit. */
const HEIGHT = 96;
/** Smallest patch looked at, as a share of the flag's height. */
const SMALLEST = 0.14;
const LEAST_OVERLAP = 0.78;
/** Fewer symbols than this cannot make the outline. */
const FEWEST_SYMBOLS = 3;

/** Whether a cell of an n by n grid (n odd) belongs to the outline, with arms one cell thick. */
const inOutline = (n: number, col: number, row: number): boolean => {
  const m = (n - 1) / 2;
  if (col < 0 || row < 0 || col >= n || row >= n) return false;
  return (
    col === m || row === m ||
    (row === 0 && col > m) || (col === n - 1 && row > m) || (row === n - 1 && col < m) || (col === 0 && row < m)
  );
};
const outlineArea = (n: number): number => {
  let area = 0;
  for (let i = 0; i < n * n; i++) if (inOutline(n, i % n, Math.floor(i / n))) area++;
  return area;
};
/** Thick and thin arms. */
const GRIDS = [5, 7].map((n) => ({ n, area: outlineArea(n) }));

type Patch = Array<readonly [x: number, y: number]>;

function matches(patch: Patch): boolean {
  const cx = patch.reduce((s, p) => s + p[0], 0) / patch.length;
  const cy = patch.reduce((s, p) => s + p[1], 0) / patch.length;
  const reach = patch.reduce((far, [x, y]) => Math.max(far, Math.hypot(x - cx, y - cy)), 0);
  for (const { n, area } of GRIDS) {
    for (const scale of [0.94, 1, 1.06]) {
      // The corners of the outline are the farthest points from its center.
      const unit = (reach * scale) / ((n / 2) * Math.SQRT2);
      const expected = area * unit * unit;
      const ratio = patch.length / expected;
      if (ratio < LEAST_OVERLAP || ratio > 1 / LEAST_OVERLAP) continue;
      for (let deg = 0; deg < 90; deg += 7.5) {
        const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
        for (const mirror of [1, -1]) {
          let both = 0;
          for (const [x, y] of patch) {
            const [dx, dy] = [(x - cx) * mirror, y - cy];
            const col = Math.floor((dx * cos - dy * sin) / unit + n / 2);
            const row = Math.floor((dx * sin + dy * cos) / unit + n / 2);
            if (inOutline(n, col, row)) both++;
          }
          if (both / (expected + patch.length - both) >= LEAST_OVERLAP) return true;
        }
      }
    }
  }
  return false;
}

/** Patches of touching cells with the same value. */
function* patches(cells: Uint8Array, w: number, h: number, smallest: number): Generator<Patch> {
  const seen = new Uint8Array(cells.length);
  for (let start = 0; start < cells.length; start++) {
    if (seen[start]) continue;
    const value = cells[start]!;
    const queue = [start];
    seen[start] = 1;
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q]!;
      const x = i % w;
      const y = (i - x) / w;
      const visit = (inside: boolean, j: number) => {
        if (!inside || seen[j] || cells[j] !== value) return;
        seen[j] = 1;
        queue.push(j);
      };
      visit(x > 0, i - 1);
      visit(x < w - 1, i + 1);
      visit(y > 0, i - w);
      visit(y < h - 1, i + w);
    }
    if (queue.length >= smallest) yield queue.map((i) => [i % w, Math.floor(i / w)] as const);
  }
}

export function hasHookedCross(doc: FlagDoc): boolean {
  if (checkCharges(doc).symbols < FEWEST_SYMBOLS) return false;
  const w = Math.max(1, Math.round((HEIGHT * doc.ratio.w) / doc.ratio.h));
  const smallest = (HEIGHT * SMALLEST) ** 2 / 2;
  const flag = rasterize(doc, w, HEIGHT);
  for (const patch of patches(flag.cells, w, HEIGHT, smallest)) if (matches(patch)) return true;

  // Pieces laid with small gaps do not touch. Take the charges of each color together as well.
  const mark = '#MARK';
  for (const color of new Set(doc.charges.flatMap((c) => c.colors))) {
    const charges = doc.charges.filter((c) => c.colors.includes(color));
    const only = rasterize({ ...doc, palette: doc.palette.map((_, i) => (i === color ? mark : '')), overlays: [], field: { type: 'plain', colors: [color === 0 ? 1 : 0] }, charges }, w, HEIGHT);
    const index = only.colors.indexOf(mark);
    const patch: Patch = [];
    only.cells.forEach((c, i) => c === index && patch.push([i % w, Math.floor(i / w)]));
    if (patch.length >= smallest && matches(patch)) return true;
  }
  return false;
}
