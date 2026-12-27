import { mapLayerColors, setFimbriation } from '../edit';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { canMerge, clashesIn, isEdging, isLight, tincturePairs } from './rule';

/** One way to share out light and dark over the parts of a flag. */
export interface TincturePlan {
  /** The flag, with edging added where the rule cannot hold without it. Its colors mean nothing yet. */
  doc: FlagDoc;
  /** Whether each part is to be light (a metal) or dark (a color). */
  light: ReadonlyMap<string, boolean>;
  /** Parts that must have one color: an edging and what it runs into. Every part is in exactly one group. */
  groups: ReadonlyArray<readonly string[]>;
  /** Overlays that were given an edging. */
  edged: readonly string[];
  /** Every pair that shares an edge. */
  touching: ReadonlyArray<readonly [string, string]>;
  /** Pairs that stay alike because nothing can be done about them. Give these the strongest contrast. */
  unavoidable: ReadonlyArray<readonly [string, string]>;
}

/** Plans kept per flag, and steps spent on looking for them. Every layout stays far below both. */
const MAX_PLANS = 64;
const MAX_STEPS = 40_000;

type Solution = Omit<TincturePlan, 'doc' | 'edged'>;

/** Assignments of light and dark with exactly `slack` pairs alike, not counting edgings that merge with the field. */
function solve(doc: FlagDoc, slack: number): Solution[] {
  const pairs = tincturePairs(doc);
  const near = new Map(listParts(doc).map((p) => [p.layerId, [] as Array<{ id: string; merge: boolean }>]));
  for (const [a, b] of pairs) {
    // An edging may run into the field or into another edging, but not into a whole overlay.
    const field = (id: string) => id.startsWith('field.') || isEdging(id);
    const merge = canMerge(a, b, doc) && field(a) && field(b);
    near.get(a)!.push({ id: b, merge });
    near.get(b)!.push({ id: a, merge });
  }
  // Neighbors follow each other, so that a dead end shows early.
  const order: string[] = [];
  const queue: string[] = [];
  for (const start of near.keys()) {
    if (!order.includes(start)) queue.push(start);
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      if (order.includes(id)) continue;
      order.push(id);
      queue.push(...near.get(id)!.map((n) => n.id));
    }
  }

  const found: Solution[] = [];
  const light = new Map<string, boolean>();
  let steps = 0;
  const visit = (at: number, clashes: ReadonlyArray<readonly [string, string]>, merged: ReadonlyArray<readonly [string, string]>) => {
    if (found.length >= MAX_PLANS || steps++ > MAX_STEPS) return;
    if (at === order.length) {
      if (clashes.length !== slack) return;
      const groups: string[][] = order.map((id) => [id]);
      const groupOf = (id: string) => groups.find((g) => g.includes(id))!;
      for (const [a, b] of merged) {
        const [p, q] = [groupOf(a), groupOf(b)];
        if (p !== q) p.push(...groups.splice(groups.indexOf(q), 1)[0]!);
      }
      found.push({ light: new Map(light), groups, touching: pairs, unavoidable: clashes });
      return;
    }
    const id = order[at]!;
    for (const value of [true, false]) {
      const alike = near.get(id)!.filter((n) => light.get(n.id) === value);
      const hard = alike.filter((n) => !n.merge).map((n) => [id, n.id] as const);
      if (clashes.length + hard.length > slack) continue;
      light.set(id, value);
      visit(at + 1, [...clashes, ...hard], [...merged, ...alike.filter((n) => n.merge).map((n) => [id, n.id] as const)]);
      light.delete(id);
    }
  };
  visit(0, [], []);
  return found;
}

/**
 * Every way (up to a limit) to make a flag alternate light and dark. Where the parts cannot do it on their own,
 * because three of them touch each other, as few overlays as possible get an edging, as in the flags of South Africa,
 * Tanzania and Kenya. Where even that does not help, as few pairs as possible stay alike.
 */
export function tincturePlans(doc: FlagDoc): TincturePlan[] {
  const bare = doc.overlays.filter((o) => !o.fimbriation && !o.hidden).map((o) => o.id);
  const choices: string[][] = [[], ...bare.map((id) => [id]), ...bare.flatMap((a, i) => bare.slice(i + 1).map((b) => [a, b]))];
  if (bare.length > 2) choices.push(bare);
  const flags = choices.map((edged) => ({ edged, doc: () => edged.reduce((d, id) => setFimbriation(d, id, { hex: '#FFFFFF' }), doc) }));
  const made = new Map<string[], FlagDoc>();
  for (let slack = 0; slack <= 3; slack++) {
    for (const size of [0, 1, 2, bare.length]) {
      const plans = flags
        .filter((f) => f.edged.length === size)
        .flatMap((f) => {
          const flag = made.get(f.edged) ?? f.doc();
          made.set(f.edged, flag);
          return solve(flag, slack).map((s) => ({ ...s, doc: flag, edged: f.edged }));
        });
      if (plans.length) return plans;
    }
  }
  return [];
}

export interface Arrangement {
  /** Parts to color, in order of importance, and the colors that must all appear among them. */
  slots: readonly string[];
  colors: readonly string[];
  /** For parts beyond the number of colors. */
  spare: readonly string[];
  /** Edging that is not among the slots takes the first of these that works. */
  edging: ReadonlyMap<string, readonly string[]>;
}

/**
 * Put given colors on the parts so that light always meets dark, as near to their order as possible. The colors
 * themselves never change. Null when no order will do.
 */
export function arrangeColors(doc: FlagDoc, { slots, colors, spare, edging }: Arrangement): FlagDoc | null {
  const hexOf = new Map(listParts(doc).map((p) => [p.layerId, p.hex]));
  const original = new Map(hexOf);
  const open = new Set([...slots, ...edging.keys()]);
  const movable = new Set(open);
  const near = new Map([...open].map((id) => [id, [] as string[]]));
  for (const [a, b] of tincturePairs(doc)) {
    near.get(a)?.push(b);
    near.get(b)?.push(a);
  }
  const fits = (id: string, hex: string) =>
    near.get(id)!.every((n) => open.has(n) || isLight(hexOf.get(n)!) !== isLight(hex) || canMerge(id, n, doc));
  const edges = [...edging.keys()];
  const spares = slots.length - colors.length;
  let steps = 0;

  const visit = (at: number, unused: readonly number[], spent: readonly string[]): FlagDoc | null => {
    if (steps++ > MAX_STEPS) return null;
    const id = slots[at] ?? edges[at - slots.length];
    if (id === undefined) {
      const failed = clashesIn(doc, hexOf).some((c) => c.layerIds.some((x) => movable.has(x)));
      return failed ? null : mapLayerColors(doc, (layerId, hex) => hexOf.get(layerId) ?? hex);
    }
    const place = (hex: string, left: readonly number[], used: readonly string[]) => {
      if (!fits(id, hex)) return null;
      hexOf.set(id, hex);
      open.delete(id);
      const done = visit(at + 1, left, used);
      open.add(id);
      return done;
    };
    if (at >= slots.length) {
      for (const hex of edging.get(id)!) {
        const done = place(hex, unused, spent);
        if (done) return done;
      }
      return null;
    }
    const tried = new Set<string>();
    // Its own color first, then the others in order.
    for (const i of [...unused.filter((x) => x === at), ...unused.filter((x) => x !== at)]) {
      const hex = colors[i]!.toUpperCase();
      if (tried.has(hex)) continue;
      tried.add(hex);
      const done = place(hex, unused.filter((x) => x !== i), spent);
      if (done) return done;
    }
    if (spent.length >= spares) return null;
    for (const hex of [original.get(id)!, ...spare]) {
      if (tried.has(hex) || spent.includes(hex) || colors.some((c) => c.toUpperCase() === hex)) continue;
      tried.add(hex);
      const done = place(hex, unused, [...spent, hex]);
      if (done) return done;
    }
    return null;
  };
  return visit(0, colors.slice(0, slots.length).map((_, i) => i), []);
}
