import { mapLayerColors, withoutHidden } from '../edit';
import { hexToOklab, PALETTE } from '../palette';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { isLight, tincturePairs } from '../tincture/rule';
import { touchingParts } from './touching';

/** Colors closer than this (in OKLab) would look like one part. */
const MIN_DISTANCE = 0.08;

const distance = (a: string, b: string) => {
  const [p, q] = [hexToOklab(a), hexToOklab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/** Used once the borrowed colors run out: the plainest swatches first. */
const FALLBACK = ['white', 'black', 'yellow', 'red', 'blue'];
const EXTRAS = [...PALETTE]
  .sort((a, b) => (FALLBACK.indexOf(a.id) + 1 || 99) - (FALLBACK.indexOf(b.id) + 1 || 99))
  .map((s) => s.hex);
/** A last resort for a part that touches a great many colors. */
const GRID = ['00', '55', 'AA', 'FF'].flatMap((r, _, v) => v.flatMap((g) => v.map((b) => `#${r}${g}${b}`)));

/**
 * The layout of one flag in the colors of another. Parts that matched in the layout still match,
 * unless they touch: in the result no two touching parts (see `touchingParts`) share a color, or
 * have colors too close to tell apart when anything better is available. Borrowed colors are used in the
 * order in which their flag lists them, unless another order sets light next to dark throughout; a layout with
 * more parts gets extra colors from the palette.
 * The result has no name, because it is neither flag.
 */
export function mashup(layoutDoc: FlagDoc, colorDoc: FlagDoc): FlagDoc {
  layoutDoc = withoutHidden(layoutDoc);
  colorDoc = withoutHidden(colorDoc);
  const parts = listParts(layoutDoc);
  const neighbors = new Map(parts.map((p) => [p.layerId, new Set<string>()]));
  for (const [a, b] of touchingParts(layoutDoc)) {
    neighbors.get(a)!.add(b);
    neighbors.get(b)!.add(a);
  }

  // Parts of one color are recolored together, except where two of them touch.
  const groups: string[][] = [];
  const byHex = new Map<string, string[][]>();
  for (const { layerId, hex } of parts) {
    const key = hex.toUpperCase();
    const same = byHex.get(key) ?? [];
    const group = same.find((g) => g.every((id) => !neighbors.get(id)!.has(layerId)));
    if (group) group.push(layerId);
    else {
      const fresh = [layerId];
      same.push(fresh);
      groups.push(fresh);
    }
    byHex.set(key, same);
  }

  const borrowed = [...new Set(listParts(colorDoc).map((p) => p.hex.toUpperCase()))];
  const colorOf = byRule(layoutDoc, groups, neighbors, borrowed) ?? inOrder(groups, neighbors, borrowed);
  return { ...mapLayerColors(layoutDoc, (id) => colorOf.get(id)!), name: '' };
}

type Neighbors = ReadonlyMap<string, ReadonlySet<string>>;

/** Steps spent on looking for an order that keeps the rule of tincture. */
const MAX_STEPS = 5000;

/**
 * Borrowed colors only, as many of them as possible and as near to their order as possible, with light next to dark
 * at every visible edge. Null when they cannot do it.
 */
function byRule(doc: FlagDoc, groups: readonly string[][], neighbors: Neighbors, borrowed: readonly string[]): Map<string, string> | null {
  const groupOf = new Map(groups.flatMap((g, i) => g.map((id) => [id, i] as const)));
  const near = groups.map((g) => new Set(g.flatMap((id) => [...neighbors.get(id)!]).map((id) => groupOf.get(id)!)));
  const alternate = groups.map(() => new Set<number>());
  for (const [a, b] of tincturePairs(doc)) {
    alternate[groupOf.get(a)!]!.add(groupOf.get(b)!);
    alternate[groupOf.get(b)!]!.add(groupOf.get(a)!);
  }
  const chosen: string[] = [];
  const light = new Map(borrowed.map((hex) => [hex, isLight(hex)]));
  let steps = 0;
  const visit = (least: number): boolean => {
    const at = chosen.length;
    const used = new Set(chosen);
    if (at === groups.length) return true;
    if (steps++ > MAX_STEPS || used.size + groups.length - at < least) return false;
    for (const hex of [...borrowed.filter((c) => !used.has(c)), ...borrowed.filter((c) => used.has(c))]) {
      if (chosen.some((c, i) => (near[at]!.has(i) && distance(c, hex) < MIN_DISTANCE) || (alternate[at]!.has(i) && light.get(c) === light.get(hex)))) continue;
      chosen.push(hex);
      if (visit(least)) return true;
      chosen.pop();
    }
    return false;
  };
  for (let least = Math.min(groups.length, borrowed.length); least > 0; least--) {
    steps = 0;
    if (visit(least)) return new Map(groups.flatMap((g, i) => g.map((id) => [id, chosen[i]!] as const)));
  }
  return null;
}

/** Each color in turn, passing over those too close to a neighbor. */
function inOrder(groups: readonly string[][], neighbors: Neighbors, borrowed: readonly string[]): Map<string, string> {
  const colorOf = new Map<string, string>();
  const used = new Set<string>();
  for (const group of groups) {
    const around = group.flatMap((id) => [...neighbors.get(id)!]).flatMap((id) => colorOf.get(id) ?? []);
    const room = (hex: string) => Math.min(Infinity, ...around.map((other) => distance(hex, other)));
    const works = (hex: string) => room(hex) >= MIN_DISTANCE;
    const color =
      borrowed.find((hex) => !used.has(hex) && works(hex)) ??
      // Reusing a borrowed color keeps the family together better than adding a stranger.
      borrowed.find(works) ??
      EXTRAS.find(works) ??
      GRID.reduce((best, hex) => (room(hex) > room(best) ? hex : best));
    used.add(color);
    for (const id of group) colorOf.set(id, color);
  }
  return colorOf;
}
