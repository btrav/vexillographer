import { mapLayerColors } from '../edit';
import { LAYOUTS, type Layout, type LayoutId } from '../layouts';
import { getSwatch, hexToOklab, type SwatchId } from '../palette';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { tincturePlans, type TincturePlan } from './assign';

type Random = () => number;

/** A small generator (mulberry32) that gives the same numbers from 0 to 1 for the same seed. */
export function seededRandom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How often each dark color turns up, roughly as on real flags, with the rarer ones given a better chance. */
const DARKS: ReadonlyArray<readonly [SwatchId, number]> = [
  ['red', 5], ['blue', 4.5], ['green', 4], ['navy', 3], ['black', 3], ['light-blue', 2.5], ['dark-green', 2], ['maroon', 2], ['orange', 2], ['purple', 1.5],
];
const LIGHTS: ReadonlyArray<readonly [SwatchId, number]> = [['white', 5], ['yellow', 4]];
/** How often one, two or three dark colors are used, where the layout has room for them. */
const DARK_COUNT: ReadonlyArray<readonly [number, number]> = [[1, 3], [2, 5], [3, 3]];
/** Two darks closer than this (in OKLab), such as navy and black, look like a mistake on one flag. */
const APART = 0.2;
/** Light and dark can still be faint side by side. Least distance (in OKLab) between touching parts: rules out orange on yellow. */
const CLEAR = 0.25;
const MAX_COLORS = 4;
const MAX_TRIES = 60;

function weighted<T>(items: ReadonlyArray<readonly [T, number]>, random: Random): T {
  let at = random() * items.reduce((sum, [, w]) => sum + w, 0);
  for (const [item, weight] of items) if ((at -= weight) < 0) return item;
  return items.at(-1)![0];
}
const pick = <T,>(items: readonly T[], random: Random): T => items[Math.floor(random() * items.length)]!;

const apart = (a: SwatchId, b: SwatchId) => {
  const [p, q] = [getSwatch(a), getSwatch(b)];
  const [x, y] = [hexToOklab(p.hex), hexToOklab(q.hex)];
  return p.family !== q.family && Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) >= APART;
};

/** Up to `count` colors that go together. */
function choose(from: ReadonlyArray<readonly [SwatchId, number]>, count: number, random: Random): string[] {
  const chosen: SwatchId[] = [];
  while (chosen.length < count) {
    const left = from.filter(([id]) => chosen.every((c) => apart(c, id)));
    if (!left.length) break;
    chosen.push(weighted(left, random));
  }
  return chosen.map((id) => getSwatch(id).hex);
}

/** Give each group one of the colors, so that every color is used. */
function deal(groups: ReadonlyArray<readonly string[]>, colors: readonly string[], random: Random): Array<[string, string]> {
  const order = [...groups].map((g) => ({ g, at: random() })).sort((a, b) => a.at - b.at);
  return order.flatMap(({ g }, i) => {
    const hex = colors[i] ?? pick(colors, random);
    return g.map((id): [string, string] => [id, hex]);
  });
}

/** Parts with only an edging between them. In one color they would look like one part with a stray line through it. */
function separated(plan: TincturePlan): Array<[string, string]> {
  const kind = new Map(listParts(plan.doc).map((p) => [p.layerId, p.kind]));
  return plan.touching.flatMap(([a, b]) => {
    const edge = [a, b].find((id) => kind.get(id) === 'fimbriation');
    if (!edge) return [];
    const inside = edge === a ? b : a;
    if (!edge.startsWith('field.') && edge !== `${inside}.fimbriation`) return [];
    return plan.touching.flatMap((pair): Array<[string, string]> => {
      const beyond = pair[0] === edge ? pair[1] : pair[1] === edge ? pair[0] : inside;
      const field = beyond.startsWith('field.') && kind.get(beyond) === 'field';
      return field && beyond !== inside && plan.light.get(beyond) === plan.light.get(inside)
        ? [[inside, beyond]]
        : [];
    });
  });
}

function paint(plan: TincturePlan, apartAt: ReadonlyArray<readonly [string, string]>, random: Random): Map<string, string> {
  const needsTwo = (light: boolean) => apartAt.some(([a]) => plan.light.get(a) === light);
  const [light, dark] = [true, false].map((v) => plan.groups.filter((g) => plan.light.get(g[0]!) === v)) as [string[][], string[][]];
  const lights = choose(LIGHTS, needsTwo(true) || (light.length > 1 && random() < 0.35) ? 2 : Math.min(light.length, 1), random);
  const room = Math.min(dark.length, MAX_COLORS - lights.length);
  const darks = room ? choose(DARKS, weighted(DARK_COUNT.filter(([n]) => n <= room && (n > 1 || !needsTwo(false))), random), random) : [];
  return new Map([...deal(light, lights, random), ...deal(dark, darks, random)]);
}

export interface RandomFlagOptions {
  /** Any layout by default. */
  layout?: LayoutId;
  /** Any of the layout's variants by default. */
  variant?: string;
  ratio?: { h: number; w: number };
  name?: string;
}

/**
 * A random flag in two to four colors, in which light always meets dark. The same numbers from `random` give the same
 * flag, so pass `seededRandom(n)` for one that can be made again.
 */
export function randomFlag(random: Random = Math.random, { layout: id, variant, ratio, name }: RandomFlagOptions = {}): FlagDoc {
  const layout: Layout = id ? LAYOUTS.find((l) => l.id === id)! : pick(LAYOUTS, random);
  const kind = variant ?? (layout.variants.length ? pick(layout.variants, random).id : undefined);
  const blank = layout.create(layout.parts.map((p) => p.hex), {
    ...(kind ? { variant: kind } : {}), ...(ratio ? { ratio } : {}), ...(name === undefined ? {} : { name }),
  });
  let plans = tincturePlans(blank);
  // On a very narrow flag the star outgrows its canton, and would touch the field as well.
  for (let size = 0.8; plans[0]!.unavoidable.length && size > 0.2; size *= 0.8) {
    plans = tincturePlans({ ...blank, charges: blank.charges.map((c) => ({ ...c, size: c.size * size })) });
  }
  const plan = pick(plans, random);
  const together = (a: string, b: string) => plan.groups.some((g) => g.includes(a) && g.includes(b));
  const apartAt = separated(plan);
  const distance = (a: string, b: string) => {
    const [p, q] = [hexToOklab(a), hexToOklab(b)];
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  };
  const faults = (colors: ReadonlyMap<string, string>) =>
    plan.touching.filter(([a, b]) => !together(a, b) && distance(colors.get(a)!, colors.get(b)!) < CLEAR).length +
    apartAt.filter(([a, b]) => colors.get(a) === colors.get(b)).length;

  let best = paint(plan, apartAt, random);
  for (let i = 0; i < MAX_TRIES && faults(best); i++) {
    const next = paint(plan, apartAt, random);
    if (faults(next) < faults(best)) best = next;
  }
  return mapLayerColors(plan.doc, (layerId) => best.get(layerId)!);
}
