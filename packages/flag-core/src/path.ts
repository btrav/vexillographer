/** Small path-building helpers. Pure number and string work, no DOM. */

export type Pt = readonly [x: number, y: number];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Format a coordinate: at most three decimals, never "-0". */
export const num = (n: number): string => String(Math.round(n * 1000) / 1000 + 0);

export const polygon = (points: readonly Pt[]): string =>
  points.length < 3 ? '' : `M${points.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;

export const rect = (x: number, y: number, w: number, h: number): string =>
  polygon([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);

/** Clip a polygon to a box (Sutherland-Hodgman). */
export function clip(points: readonly Pt[], box: Box): Pt[] {
  const edges: Array<(p: Pt) => number> = [
    (p) => p[0] - box.x,
    (p) => box.x + box.w - p[0],
    (p) => p[1] - box.y,
    (p) => box.y + box.h - p[1],
  ];
  let out: Pt[] = [...points];
  for (const inside of edges) {
    const input = out;
    out = [];
    input.forEach((b, i) => {
      const a = input[(i + input.length - 1) % input.length]!;
      const da = inside(a);
      const db = inside(b);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      if (db >= 0) out.push(b);
    });
  }
  return out.filter((p, i) => {
    const q = out[(i + out.length - 1) % out.length]!;
    return Math.abs(p[0] - q[0]) > 1e-6 || Math.abs(p[1] - q[1]) > 1e-6;
  });
}

/**
 * Circular arc as cubic segments, angles in degrees clockwise from 12 o'clock.
 * Returns only the "C..." part; the pen must already be at the start point.
 */
export function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 90));
  const step = ((to - from) / steps) * (Math.PI / 180);
  const k = (4 / 3) * Math.tan(step / 4) * r;
  let d = '';
  for (let i = 0; i < steps; i++) {
    const a = from * (Math.PI / 180) + i * step;
    const b = a + step;
    const [ax, ay] = [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const [bx, by] = [cx + r * Math.sin(b), cy - r * Math.cos(b)];
    const c = [ax + k * Math.cos(a), ay + k * Math.sin(a), bx - k * Math.cos(b), by - k * Math.sin(b), bx, by];
    d += `C${c.map((n) => String(Math.round(n * 1e6) / 1e6 + 0)).join(' ')}`;
  }
  return d;
}

/** Map every coordinate pair of a path that uses only absolute M, L, C and Z. */
export function transformPath(d: string, map: (x: number, y: number) => Pt): string {
  return d.replace(/([MLC])([^MLCZ]*)/g, (_, cmd: string, args: string) => {
    const n = (args.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    const out: string[] = [];
    for (let i = 0; i + 1 < n.length; i += 2) out.push(map(n[i]!, n[i + 1]!).map(num).join(' '));
    return cmd + out.join(' ');
  });
}
