import { withoutHidden } from '../edit';
import { flagBox } from '../geometry';
import type { Box, Pt } from '../path';
import { shapes } from '../render';
import type { Field, FlagDoc } from '../schema';

type Polygon = Pt[];

/** How far apart (in shape units) two parts may be and still count as touching. */
const REACH = 0.5;

/** Path data as closed polygons, with curves cut into short lines. */
function polygons(d: string): Polygon[] {
  const out: Polygon[] = [];
  let current: Polygon = [];
  for (const [, cmd, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (args!.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    if (cmd === 'M') out.push((current = []));
    if (cmd === 'C') {
      for (let i = 0; i + 5 < n.length; i += 6) {
        const p = [current.at(-1)!, [n[i]!, n[i + 1]!], [n[i + 2]!, n[i + 3]!], [n[i + 4]!, n[i + 5]!]] as const;
        for (let k = 1; k <= 6; k++) {
          const t = k / 6;
          const c = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
          const mix = (axis: 0 | 1) => p.reduce((sum, q, j) => sum + q[axis] * c[j]!, 0);
          current.push([mix(0), mix(1)]);
        }
      }
    } else for (let i = 0; i + 1 < n.length; i += 2) current.push([n[i]!, n[i + 1]!]);
  }
  return out.filter((p) => p.length > 2);
}

/** Enlarge a polygon a little from its middle, without leaving the flag. */
function grow(polygon: Polygon, flag: Box): Polygon {
  const [xs, ys] = [polygon.map((p) => p[0]), polygon.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const kx = 1 + (2 * REACH) / Math.max(x1 - x0, 1);
  const ky = 1 + (2 * REACH) / Math.max(y1 - y0, 1);
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 0.05), max - 0.05);
  return polygon.map(([x, y]) => [clamp(cx + (x - cx) * kx, flag.w), clamp(cy + (y - cy) * ky, flag.h)]);
}

const side = (a: Pt, b: Pt, p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** Nonzero winding rule, like the renderer. */
function contains(area: readonly Polygon[], p: Pt): boolean {
  let winding = 0;
  for (const polygon of area) {
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      if (a[1] <= p[1] && b[1] > p[1] && side(a, b, p) > 0) winding++;
      else if (a[1] > p[1] && b[1] <= p[1] && side(a, b, p) < 0) winding--;
    });
  }
  return winding !== 0;
}

function outlinesCross(p: Polygon, area: readonly Polygon[]): boolean {
  return p.some((a, i) => {
    const b = p[(i + 1) % p.length]!;
    return area.some((q) =>
      q.some((c, j) => {
        const d = q[(j + 1) % q.length]!;
        return side(a, b, c) > 0 !== side(a, b, d) > 0 && side(c, d, a) > 0 !== side(c, d, b) > 0;
      }),
    );
  });
}

/** Pairs of field colors that share an edge. Meeting at a corner, as opposite quarters do, does not count. */
function fieldPairs(field: Field): Array<[number, number]> {
  switch (field.type) {
    case 'plain':
      return [];
    case 'stripes': {
      const n = field.colors.length;
      return Array.from({ length: field.count - 1 }, (_, i): [number, number] => [i % n, (i + 1) % n]).filter(([a, b]) => a !== b);
    }
    case 'quartered':
      return [[0, 1], [0, 2], [1, 3], [2, 3]];
    case 'per-saltire':
      return [[0, 1], [1, 2], [2, 3], [3, 0]];
    case 'corner-rays':
      return field.colors.slice(1).map((_, i): [number, number] => [i, i + 1]);
    default:
      return [[0, 1]];
  }
}

/**
 * Pairs of layer ids that meet on the finished flag. Field parts touch when they share an edge. Anything
 * else touches what it is painted on, working down through the layers until one lies under all of it.
 * An overlay with edging touches only the edging. Errs on the side of reporting a pair.
 */
export function touchingParts(doc: FlagDoc): Array<[string, string]> {
  doc = withoutHidden(doc);
  const flag = flagBox(doc);
  const pairs = new Map<string, [string, string]>();
  const add = (a: string, b: string) => pairs.set([a, b].sort().join(' '), [a, b]);
  for (const [a, b] of fieldPairs(doc.field)) add(`field.${a}`, `field.${b}`);

  const layers = shapes(doc).map((s) => ({ id: s.layerId, role: s.role, area: polygons(s.d) }));
  layers.forEach((upper, i) => {
    if (upper.role === 'field') return;
    const beneath = layers.slice(0, i).reverse();
    if (beneath[0]!.id === `${upper.id}.fimbriation`) {
      add(upper.id, beneath[0]!.id);
      return;
    }
    // Each copy of a repeated charge may sit on something different.
    for (const copy of upper.area) {
      const outline = grow(copy, flag);
      for (const lower of beneath) {
        const crossing = outlinesCross(outline, lower.area);
        const inside = contains(lower.area, outline[0]!);
        const around = lower.area.some((p) => contains([outline], p[0]!));
        if (crossing || inside || around) add(upper.id, lower.id);
        if (inside && !crossing && !around) break;
      }
    }
  });
  return [...pairs.values()];
}
