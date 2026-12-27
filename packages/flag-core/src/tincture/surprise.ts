import { mapLayerColors } from '../edit';
import { luminanceRatio } from '../heraldry/tinctures';
import { createFromLayout, LAYOUTS, type Layout, type LayoutId } from '../layouts';
import { getSwatch, hexToOklab, type SwatchId } from '../palette';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { tincturePlans, type TincturePlan } from './assign';
import { partAreas } from './rule';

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
  ['red', 5], ['blue', 4.5], ['green', 4], ['navy', 3], ['black', 3], ['dark-green', 2], ['maroon', 2], ['orange', 2], ['purple', 1.5],
];
/** Which light color a flag gets. Settled once per flag, before anything else, so that no retry can shift the shares. */
const LIGHTS: ReadonlyArray<readonly [SwatchId, number]> = [['white', 60], ['yellow', 20], ['light-blue', 20]];
/** How often a flag with two or more separate light parts uses a second light color. White is always one of the two. */
const SECOND_LIGHT = 0.12;
/** How often one, two or three dark colors are used, where the layout has room for them. */
const DARK_COUNT: ReadonlyArray<readonly [number, number]> = [[1, 3], [2, 5], [3, 3]];
/** Light colors are accents: how often they get the lesser part of the cloth, where the layout allows either. */
const ACCENT = 0.85;
/** This near to half the cloth, light and dark count as even. */
const EVEN = 0.04;
/** Two darks closer than this (in OKLab), such as navy and black, look like a mistake on one flag. */
const APART = 0.2;
/** Light and dark can still be faint side by side. Least luminance ratio between them: rules out orange beside yellow or light blue. */
const CLEAR = 1.6;
const MAX_COLORS = 4;
const MAX_TRIES = 60;
/** Attempts at a design that is not taken: in one layout before moving on to another, and in all. */
const PER_LAYOUT = 20;
const MAX_ATTEMPTS = 60;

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

/** Up to `count` dark colors that go together and show up beside the given light ones. */
function chooseDarks(count: number, lights: readonly string[], random: Random): string[] {
  const clear = DARKS.filter(([id]) => lights.every((hex) => luminanceRatio(hex, getSwatch(id).hex) >= CLEAR));
  const chosen: SwatchId[] = [];
  while (chosen.length < count) {
    const left = clear.filter(([id]) => chosen.every((c) => apart(c, id)));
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

/**
 * One way to share out light and dark: one in which light covers no more than half of the flag, for an accent, or one in
 * which it covers more. Where the layout does not offer both, any will do.
 */
function choosePlan(plans: readonly TincturePlan[], accent: boolean, random: Random): TincturePlan {
  const accents: Array<[TincturePlan, number]> = [];
  const fields: Array<[TincturePlan, number]> = [];
  for (const plan of plans) {
    const areas = partAreas(plan.doc);
    const light = [...plan.light].reduce((sum, [id, is]) => sum + (is ? areas.get(id)! : 0), 0);
    // The less light an accent takes, the more often it is chosen: a middle stripe rather than two outer ones.
    if (light > 0.5 + EVEN) fields.push([plan, 1]);
    else accents.push([plan, 1 / Math.max(light, 0.1)]);
  }
  const wanted = accent ? accents : fields;
  return weighted(wanted.length ? wanted : [...accents, ...fields], random);
}

function paint(plan: TincturePlan, apartAt: ReadonlyArray<readonly [string, string]>, light: SwatchId, random: Random): Map<string, string> {
  const areas = partAreas(plan.doc);
  const size = (g: readonly string[]) => g.reduce((sum, id) => sum + areas.get(id)!, 0);
  const needsTwo = (value: boolean) => apartAt.some(([a]) => plan.light.get(a) === value);
  const [lights, darks] = [true, false].map((v) => plan.groups.filter((g) => plan.light.get(g[0]!) === v)) as [string[][], string[][]];
  // The flag's own light color goes on the largest light part, a second one on a single smaller part.
  const [, ...smaller] = lights.sort((a, b) => size(b) - size(a));
  const two = smaller.length > 0 && (needsTwo(true) || random() < SECOND_LIGHT);
  const second = light === 'white' ? weighted(LIGHTS.filter(([id]) => id !== 'white'), random) : 'white';
  const odd = two ? pick(smaller, random) : undefined;
  const used = (two ? [light, second] : [light]).map((id) => getSwatch(id).hex);
  const room = Math.min(darks.length, MAX_COLORS - used.length);
  const count = weighted(DARK_COUNT.filter(([n]) => n <= room && (n > 1 || !needsTwo(false))), random);
  return new Map([
    ...lights.flatMap((g) => g.map((id): [string, string] => [id, used[g === odd ? 1 : 0]!])),
    ...deal(darks, chooseDarks(count, used, random), random),
  ]);
}

export interface RandomFlagOptions {
  /** Any layout by default. */
  layout?: LayoutId;
  /** Any of the layout's variants by default. */
  variant?: string;
  ratio?: { h: number; w: number };
  name?: string;
  /**
   * Designs that will not do, such as twins of real flags (`isTwin`). After 60 of them in a row, which has not been seen,
   * the answer is one fixed design that is known to be free, whatever the layout asked for.
   */
  taken?: (doc: FlagDoc) => boolean;
}

/**
 * A random flag in two to four colors, in which light always meets dark and is mostly the accent. The same numbers from
 * `random` give the same flag, so pass `seededRandom(n)` for one that can be made again.
 */
export function randomFlag(random: Random = Math.random, options: RandomFlagOptions = {}): FlagDoc {
  const { layout: id, variant, ratio, name, taken = () => false } = options;
  // Like the light color, settled ahead of any retry. Otherwise the layouts with many twins would drift toward light fields.
  const light = weighted(LIGHTS, random);
  const accent = random() < ACCENT;
  let layout!: Layout;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    // A layout keeps its turn for a while, or those with few free designs would hardly ever come up.
    if (attempt % PER_LAYOUT === 0) layout = id ? LAYOUTS.find((l) => l.id === id)! : pick(LAYOUTS, random);
    const kind = variant ?? (layout.variants.length ? pick(layout.variants, random).id : undefined);
    const flag = { ...colored(choosePlan(plansFor(layout, kind, ratio), accent, random), light, random), name: name ?? '' };
    if (!taken(flag)) return flag;
  }
  return lastResort({ ...(ratio ? { ratio } : {}), ...(name === undefined ? {} : { name }) });
}

/** Plans depend on the shapes alone, and finding them is the slow part. Kept for one ratio, which seldom changes. */
let known: { aspect: number; plans: Map<string, TincturePlan[]> } | undefined;

function plansFor(layout: Layout, variant: string | undefined, ratio = { h: 2, w: 3 }): TincturePlan[] {
  const aspect = ratio.w / ratio.h;
  if (known?.aspect !== aspect) known = { aspect, plans: new Map() };
  const key = `${layout.id} ${variant}`;
  const found = known.plans.get(key);
  // 4:6 has the shapes of 2:3, but the flag keeps the numbers it was given.
  if (found) return found.map((p) => ({ ...p, doc: withRatio(p.doc, ratio) }));
  const plans = search(layout.create(layout.parts.map((p) => p.hex), { ...(variant ? { variant } : {}), ratio }));
  known.plans.set(key, plans);
  return plans;
}

const withRatio = (doc: FlagDoc, ratio: FlagDoc['ratio']): FlagDoc =>
  doc.ratio.h === ratio.h && doc.ratio.w === ratio.w ? doc : { ...doc, ratio };

function search(blank: FlagDoc): TincturePlan[] {
  let plans = tincturePlans(blank);
  // On a very narrow flag the star outgrows its canton, and would touch the field as well.
  for (let size = 0.8; plans[0]!.unavoidable.length && size > 0.2; size *= 0.8) {
    plans = tincturePlans({ ...blank, charges: blank.charges.map((c) => ({ ...c, size: c.size * size })) });
  }
  return plans;
}

function colored(plan: TincturePlan, light: SwatchId, random: Random): FlagDoc {
  const apartAt = separated(plan);
  const faults = (colors: ReadonlyMap<string, string>) => apartAt.filter(([a, b]) => colors.get(a) === colors.get(b)).length;
  let best = paint(plan, apartAt, light, random);
  for (let i = 0; i < MAX_TRIES && faults(best); i++) {
    const next = paint(plan, apartAt, light, random);
    if (faults(next) < faults(best)) best = next;
  }
  return mapLayerColors(plan.doc, (layerId) => best.get(layerId)!);
}

/** A design no real flag comes near, in any ratio. A test holds it against the whole reference set. */
export const lastResort = (options: Pick<RandomFlagOptions, 'ratio' | 'name'> = {}): FlagDoc =>
  createFromLayout('gyronny', (['purple', 'white'] as const).map((s) => getSwatch(s).hex), { variant: '16', ...options });
