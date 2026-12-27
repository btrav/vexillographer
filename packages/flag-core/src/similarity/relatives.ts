import { withoutHidden } from '../edit';
// Not from '../reference': that would bring in the regional and city flags as well.
import { NATIONAL_FLAGS } from '../reference/national';
import type { ReferenceFlag, ReferenceKind } from '../reference/types';
import type { FlagDoc } from '../schema';
import { listed, nameInFull, nameSeveral } from './names';
import { gridDistance, signature, turned, type Signature } from './raster';
import { colorFamily, colorName, compareColors, structure, type Structure, type SymbolTally } from './structure';

export type Band = 'Twin' | 'Close cousin' | 'Distant relative' | 'Same layout';

export interface Relative {
  id: string;
  /** As it reads inside a sentence: "the Netherlands". */
  name: string;
  band: Band;
  /** Whole sentences, the most telling one first. */
  reasons: string[];
  /** 0 to 1. For sorting only: it is not a percentage of anything. */
  score: number;
  doc: FlagDoc;
  kind: ReferenceKind;
  /** The country of a region or city, as it reads in a sentence: "the United States". */
  country?: string;
  simplified: boolean;
  /** Set when more than one version of the flag is flown. */
  versionNote?: string;
}

interface Look {
  signature: Signature;
  structure: Structure;
}
interface Entry extends Look {
  flag: ReferenceFlag;
}

const look = (doc: FlagDoc): Look => ({ signature: signature(doc), structure: structure(doc) });

/** The flags in the comparison. Grows by whole sets, so that an answer never rests on half of one. */
let entries: Entry[] = [];
const prepared = new Map<readonly ReferenceFlag[], Entry[]>();
/**
 * Builds the signatures of a set of flags and then adds the set to the comparison. Nations and territories need no
 * call: the first query adds them by itself. A page that must stay responsive can call this ahead, with a time
 * budget, until it returns true. `SUBNATIONAL_FLAGS` are compared only once they have been added this way.
 */
export function prepareReference(budgetMs = Infinity, flags: readonly ReferenceFlag[] = NATIONAL_FLAGS): boolean {
  const end = Date.now() + budgetMs;
  const done = prepared.get(flags) ?? [];
  if (done.length === flags.length) return true;
  prepared.set(flags, done);
  while (done.length < flags.length) {
    const flag = flags[done.length]!;
    done.push({ flag, ...look(flag.doc) });
    if (Date.now() >= end) break;
  }
  if (done.length < flags.length) return false;
  entries = [...entries, ...done.filter((e) => e.flag.matchable)];
  return true;
}

const capitalized = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Symbols

const SYMBOL_NAMES: Record<string, [one: string, many: string]> = {
  'star-5': ['star', 'stars'],
  'star-6': ['six-pointed star', 'six-pointed stars'],
  'star-7': ['seven-pointed star', 'seven-pointed stars'],
  disc: ['disc', 'discs'],
  ring: ['ring', 'rings'],
  crescent: ['crescent', 'crescents'],
  sun: ['sun', 'suns'],
  cross: ['small cross', 'small crosses'],
  triangle: ['small triangle', 'small triangles'],
  diamond: ['diamond', 'diamonds'],
  square: ['square', 'squares'],
  'star-8': ['eight-pointed star', 'eight-pointed stars'],
  'star-12': ['twelve-pointed star', 'twelve-pointed stars'],
  'rising-sun': ['rising sun', 'rising suns'],
  'maple-leaf': ['maple leaf', 'maple leaves'],
  trefoil: ['clover leaf', 'clover leaves'],
  'fleur-de-lis': ['fleur-de-lis', 'fleurs-de-lis'],
  conifer: ['fir tree', 'fir trees'],
  tree: ['tree', 'trees'],
  'wheat-ear': ['ear of wheat', 'ears of wheat'],
  eagle: ['eagle', 'eagles'],
  bird: ['bird', 'birds'],
  fish: ['fish', 'fish'],
  scallop: ['shell', 'shells'],
  mountain: ['mountain', 'mountains'],
  waves: ['set of waves', 'sets of waves'],
  ship: ['sailboat', 'sailboats'],
  anchor: ['anchor', 'anchors'],
  tower: ['tower', 'towers'],
  crown: ['crown', 'crowns'],
  key: ['key', 'keys'],
  sword: ['sword', 'swords'],
  cog: ['cogwheel', 'cogwheels'],
  wheel: ['wheel', 'wheels'],
  heart: ['heart', 'hearts'],
};
const symbolName = (s: SymbolTally): string => {
  const [one, many] = SYMBOL_NAMES[s.kind] ?? ['symbol', 'symbols'];
  return s.count === 1 ? `${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}` : `${s.count} ${many}`;
};
const symbolList = (symbols: SymbolTally[]) => listed(symbols.map(symbolName));

/** Null when the symbols agree; otherwise a sentence about how they do not. */
function symbolDifference(query: Structure, entry: Entry): string | null {
  const [mine, theirs] = [query.symbols, entry.structure.symbols];
  const name = capitalized(entry.flag.name);
  if (!mine.length && !theirs.length) return null;
  if (!theirs.length) return `Yours also has ${symbolList(mine)}.`;
  // On a simplified flag the symbols may be stand-ins, so they are not described as if they were real.
  const vague = entry.flag.simplified;
  if (!mine.length) return vague ? `${name} also has a symbol.` : `${name} also has ${symbolList(theirs)}.`;
  const sameKinds = mine.length === theirs.length && mine.every((m) => theirs.some((t) => t.kind === m.kind && t.count === m.count));
  if (!sameKinds) return vague ? 'The symbols differ.' : `Yours has ${symbolList(mine)}. ${name} has ${symbolList(theirs)}.`;
  for (const m of mine) {
    const t = theirs.find((s) => s.kind === m.kind)!;
    const it = `The ${SYMBOL_NAMES[m.kind]?.[m.count === 1 ? 0 : 1] ?? 'symbols'}`;
    const [are, sit] = m.count === 1 ? ['is', 'sits'] : ['are', 'sit'];
    if (compareColors(m.hex, t.hex) === 'different') return vague ? 'The symbols differ.' : `${it} ${are} a different color.`;
    if (Math.hypot(m.x - t.x, m.y - t.y) > 0.13) return `${it} ${sit} in a different place.`;
    if (Math.max(m.size / t.size, t.size / m.size) > 1.7) return `${it} ${are} a different size.`;
  }
  return null;
}

// Colors, part by part

type ColorRelation =
  | { kind: 'match'; shade: boolean; far: boolean }
  | { kind: 'swapped'; pair: [string, string]; only: boolean }
  | { kind: 'reordered' }
  | { kind: 'partial'; matched: number; total: number };

function compareGround(mine: readonly string[], theirs: readonly string[]): ColorRelation {
  // Two fields of many stripes list each color once, so one list can be longer than the other.
  if (mine.length !== theirs.length) return { kind: 'partial', matched: 0, total: mine.length };
  const matches = mine.map((hex, i) => compareColors(hex, theirs[i]!));
  if (!matches.includes('different')) {
    return { kind: 'match', shade: matches.some((m) => m !== 'same'), far: matches.includes('far-shade') };
  }
  // Give every color that would be called the same one number, then see whether one flag is the other
  // with its colors handed out differently.
  const classes: string[] = [];
  const classOf = (hex: string) => {
    const at = classes.findIndex((c) => compareColors(c, hex) !== 'different');
    return at >= 0 ? at : classes.push(hex) - 1;
  };
  const [a, b] = [mine.map(classOf), theirs.map(classOf)];
  const map = new Map<number, number>();
  const consistent = b.every((from, i) => {
    if (!map.has(from)) map.set(from, a[i]!);
    return map.get(from) === a[i];
  });
  const sameSet = new Set(a).size === new Set(b).size && a.every((c) => b.includes(c));
  if (consistent && sameSet) {
    const moved = [...map].filter(([from, to]) => from !== to);
    if (moved.length === 2) return { kind: 'swapped', pair: [classes[moved[0]![0]]!, classes[moved[1]![0]]!], only: map.size === 2 };
    if (moved.length > 2) return { kind: 'reordered' };
  }
  return { kind: 'partial', matched: matches.filter((m) => m !== 'different').length, total: matches.length };
}

/** Share of the flag's surface that has a counterpart of the same color on the other flag, 0 to 1. */
function sharedArea(a: Signature['area'], b: Signature['area']): number {
  const left = new Map(b);
  let shared = 0;
  for (const [hex, share] of a) {
    let open = share;
    for (const [other, rest] of left) {
      if (open <= 0) break;
      if (rest <= 0 || compareColors(hex, other) === 'different') continue;
      const both = Math.min(open, rest);
      open -= both;
      left.set(other, rest - both);
      shared += both;
    }
  }
  return shared;
}

// Putting it together

/** Below this the two pictures are the same to the eye, however they are built. */
const SAME_PICTURE = 0.012;
/** A turned or color-swapped version this close counts as the same design. */
const SAME_TURNED = 0.05;
/** Without a common layout, flags this close still share a general look. */
const SIMILAR_PICTURE = 0.1;

const BANDS: Record<Band, [from: number, to: number]> = {
  Twin: [0.85, 0.99],
  'Close cousin': [0.6, 0.85],
  'Distant relative': [0.35, 0.6],
  'Same layout': [0.1, 0.35],
};

interface Finding {
  band: Band;
  reasons: string[];
  /** 0 to 1: how well the structure agrees. */
  structural: number;
  /** Grid distance of the version that matched. */
  distance: number;
}

interface Query extends Look {
  mirrored: Float32Array;
  flipped: Float32Array;
  /** The flag with its two main colors exchanged. Null when it does not have exactly two. */
  swapped: Float32Array | null;
}

function swappedGrid(doc: FlagDoc, { area }: Signature): Float32Array | null {
  const main = [...area].filter(([, share]) => share >= 0.03);
  if (main.length !== 2) return null;
  const [[a], [b]] = main as [[string, number], [string, number]];
  return signature({ ...doc, palette: doc.palette.map((hex) => (hex === a ? b : hex === b ? a : hex)) }).grid;
}

/** The same colors in the same places, or simply the same picture. Null for anything less. */
function compareAlike({ signature: { grid }, structure: mine }: Look, entry: Entry, distance = gridDistance(grid, entry.signature.grid)): Finding | null {
  const theirs = entry.structure;
  const samePicture = distance < SAME_PICTURE;
  const relation = mine.key === theirs.key ? compareGround(mine.ground, theirs.ground) : null;
  if (relation?.kind !== 'match' && !samePicture) return null;
  const symbols = symbolDifference(mine, entry);
  const differences: string[] = [];
  const [outline] = [...mine.outlines, ...theirs.outlines];
  if (!samePicture) {
    if (mine.outlines.length !== theirs.outlines.length) {
      differences.push(`Only the ${colorName(outline!)} outline differs.`);
    } else if (mine.outlines.some((hex, i) => compareColors(hex, theirs.outlines[i]!) === 'different')) {
      differences.push('The outline is a different color.');
    }
    if (mine.stripes && theirs.stripes) {
      if (mine.stripes.count !== theirs.stripes.count) {
        differences.push(`Yours has ${mine.stripes.count} stripes. ${capitalized(entry.flag.name)} has ${theirs.stripes.count}.`);
      } else if (mine.stripes.edges.some((e, i) => Math.abs(e - theirs.stripes!.edges[i]!) > 0.04)) {
        differences.push('The stripes have different widths.');
      }
    }
    // On a plain field a shade is all there is, so it counts for more there.
    const plain = mine.ground.length === 1;
    if (!plain && !differences.length && !symbols && distance > 0.2) differences.push('The parts have different sizes.');
    if ((relation?.kind === 'match' && relation.far) || (plain && distance > 0.12)) differences.push('The shades are far apart.');
  }
  if (symbols) differences.push(symbols);
  const shade = relation?.kind === 'match' && relation.shade;
  const lead = !shade
    ? 'Same layout and colors.'
    : `Same layout and color order.${differences.length ? '' : ' Only the shade differs.'}`;
  // A plain field with some symbol in the middle is a common idea; without a symbol in common it is not kinship.
  const strangers = mine.key === 'plain+symbol' && !mine.symbols.some((m) => theirs.symbols.some((t) => t.kind === m.kind));
  return {
    band: !differences.length ? 'Twin' : strangers ? 'Distant relative' : 'Close cousin',
    reasons: [lead, ...differences],
    structural: differences.length ? Math.max(0.6, 1 - 0.13 * differences.length) : 1,
    distance,
  };
}

function compare(query: Query, entry: Entry): Finding | null {
  const [mine, theirs] = [query.structure, entry.structure];
  const distance = gridDistance(query.signature.grid, entry.signature.grid);
  const alike = compareAlike(query, entry, distance);
  if (alike) return alike;
  const symbols = symbolDifference(mine, entry);
  const sameKey = mine.key === theirs.key;
  const relation = sameKey ? compareGround(mine.ground, theirs.ground) : null;

  const extra: string[] = [];
  if (!mine.outlines.length !== !theirs.outlines.length) {
    const [owner, hex] = mine.outlines.length ? ['Yours', mine.outlines[0]!] : [capitalized(entry.flag.name), theirs.outlines[0]!];
    extra.push(`${owner} also has ${/^[aeiou]/.test(colorName(hex)) ? 'an' : 'a'} ${colorName(hex)} outline.`);
  }
  if (symbols) extra.push(symbols);
  const cousin = (reason: string, d: number): Finding => ({
    band: 'Close cousin', reasons: [reason, ...extra], structural: symbols ? 0.7 : 0.85, distance: d,
  });
  const turnedDistance = {
    mirrored: gridDistance(query.mirrored, entry.signature.grid),
    flipped: gridDistance(query.flipped, entry.signature.grid),
  };

  if (sameKey && mine.onlyStripes && mine.ground.length > 2) {
    const reversed = compareGround([...mine.ground].reverse(), theirs.ground);
    if (reversed.kind === 'match') {
      return cousin('Same colors in the opposite order.', turnedDistance[mine.stripes!.orientation === 'vertical' ? 'mirrored' : 'flipped']);
    }
  }
  if (relation?.kind === 'swapped') {
    const [a, b] = relation.pair.map(colorFamily);
    const reason = relation.only ? 'Same two colors, swapped.' : `Same layout, with ${a} and ${b} swapped.`;
    const swapped = relation.only && query.swapped ? gridDistance(query.swapped, entry.signature.grid) : distance;
    // On a plain field two colors and an unrelated symbol are little to go by.
    if (symbols && mine.key === 'plain+symbol') {
      return { band: 'Distant relative', reasons: [reason, ...extra], structural: 0.5, distance: swapped };
    }
    return cousin(reason, swapped);
  }
  if (turnedDistance.mirrored < SAME_TURNED && turnedDistance.mirrored < distance - 0.04) {
    return cousin('Same design in mirror image: the pole side and the free end trade places.', turnedDistance.mirrored);
  }
  if (turnedDistance.flipped < SAME_TURNED && turnedDistance.flipped < distance - 0.04) {
    return cousin('Same design, upside down.', turnedDistance.flipped);
  }
  if (query.swapped && !sameKey) {
    const swapped = gridDistance(query.swapped, entry.signature.grid);
    if (swapped < SAME_TURNED && swapped < distance - 0.04) return cousin('Same two colors, swapped.', swapped);
  }

  if (relation?.kind === 'reordered') {
    return { band: 'Distant relative', reasons: ['Same layout, with the same colors in a different order.', ...extra], structural: 0.6, distance };
  }
  if (relation?.kind === 'partial') {
    const { matched, total } = relation;
    const share = matched / total;
    if (matched === 0) return { band: 'Same layout', reasons: ['Same layout, different colors.', ...extra], structural: 0.2, distance };
    return {
      band: share >= 0.6 ? 'Close cousin' : 'Distant relative',
      reasons: [`Same layout, ${matched} of ${total} colors in the same places.`, ...extra],
      structural: share * (symbols ? 0.7 : 0.8),
      distance,
    };
  }

  if (mine.onlyStripes && theirs.onlyStripes && mine.stripes!.count === theirs.stripes!.count) {
    if (compareGround(mine.ground, theirs.ground).kind === 'match') {
      const [yours, other] =
        mine.stripes!.orientation === theirs.stripes!.orientation
          ? mine.stripes!.wavy ? ['wavy', 'straight'] : ['straight', 'wavy']
          : mine.stripes!.orientation === 'vertical' ? ['upright', 'level'] : ['level', 'upright'];
      return {
        band: 'Distant relative',
        reasons: [`Same colors in the same order, but your stripes are ${yours} and these are ${other}.`, ...extra],
        structural: 0.7, distance,
      };
    }
  }
  if (distance < SIMILAR_PICTURE) {
    return { band: 'Distant relative', reasons: ['A different layout, but the colors fall in much the same places.', ...extra], structural: 0.4, distance };
  }
  if (mine.layout && mine.layout === theirs.layout) {
    const shared = sharedArea(query.signature.area, entry.signature.area);
    return shared >= 0.6
      ? { band: 'Distant relative', reasons: ['The same kind of layout, and most of the same colors.', ...extra], structural: 0.5 * shared, distance }
      : { band: 'Same layout', reasons: ['The same kind of layout, different colors.', ...extra], structural: 0.3 * shared, distance };
  }
  return null;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function relate(query: Query, entry: Entry): Relative | null {
  const found = compare(query, entry);
  if (!found) return null;
  const { flag } = entry;
  const reasons = [...found.reasons];
  let { band } = found;
  if (flag.simplified) {
    // The real flag has more on it than our drawing, so nothing drawn here can be its twin.
    if (band === 'Twin') band = 'Close cousin';
    if (band === 'Close cousin') {
      reasons.push(`Our drawing is simplified: ${lowerFirst(flag.simplificationNote)}`);
      // Looking like a disc that stands in for a seal is not looking like the flag.
      if (flag.standIn) band = 'Distant relative';
    }
  }
  const sameRatio = Math.abs(Math.log(query.structure.aspect / entry.structure.aspect)) < 0.02;
  if (found.band === 'Twin' && !sameRatio) {
    reasons.push(`The proportions differ: ${capitalized(flag.name)} is ${flag.ratio.h}:${flag.ratio.w}.`);
  }
  const identical = found.band === 'Twin' && sameRatio && found.distance < 1e-4;
  const [low, high] = BANDS[band];
  const picture = Math.max(0, 1 - found.distance / 0.35);
  const stretch = Math.min(0.1, Math.abs(Math.log(query.structure.aspect / entry.structure.aspect)) / 5);
  const closeness = Math.max(0, (found.structural + picture) / 2 - stretch);
  const score = Math.max(low, low + (high - low) * closeness - HANDICAP[flag.kind]);
  // A pixel-for-pixel match comes first even when its band is held down.
  return {
    id: flag.id, name: flag.name, band, reasons, score: identical ? 1 : score, doc: flag.doc, kind: flag.kind, simplified: flag.simplified,
    ...(flag.country ? { country: flag.country } : {}),
    ...(flag.versionNote ? { versionNote: flag.versionNote } : {}),
  };
}

const RANK: Record<ReferenceKind, number> = { national: 0, territory: 1, regional: 2, city: 3 };
/** Better-known flags go first when it makes no visible difference. */
const HANDICAP: Record<ReferenceKind, number> = { national: 0, territory: 0.004, regional: 0.012, city: 0.016 };
const betterKnown = (a: Relative, b: Relative) => RANK[a.kind] - RANK[b.kind] || Number(a.simplified) - Number(b.simplified);

const cache = new WeakMap<FlagDoc, { among: readonly Entry[]; found: readonly Relative[] }>();

function allRelatives(doc: FlagDoc, kinds?: readonly ReferenceKind[]): readonly Relative[] {
  const found = everyRelative(doc);
  return kinds ? found.filter((r) => kinds.includes(r.kind)) : found;
}

function everyRelative(doc: FlagDoc): readonly Relative[] {
  prepareReference();
  doc = withoutHidden(doc);
  const known = cache.get(doc);
  if (known?.among === entries) return known.found;
  const own = look(doc);
  const query: Query = {
    ...own,
    mirrored: turned(own.signature.grid, 'mirrored'),
    flipped: turned(own.signature.grid, 'flipped'),
    swapped: swappedGrid(doc, own.signature),
  };
  const found = entries
    .map((entry) => relate(query, entry))
    .filter((r) => r !== null)
    // Flags that differ only by an emblem we do not draw tie at the top; the complete one goes first.
    .sort((a, b) => b.score - a.score || Number(b.band === 'Twin') - Number(a.band === 'Twin') || betterKnown(a, b));
  cache.set(doc, { among: entries, found });
  return found;
}

/**
 * Whether a design is taken: a twin of any flag prepared so far. Stricter than the band. Twins of our simplified drawings
 * count too, although the list calls those close cousins, and so does the same picture made of other symbols.
 */
export function isTwin(doc: FlagDoc): boolean {
  prepareReference();
  const own = look(withoutHidden(doc));
  return entries.some((entry) => {
    // With another structure only the very same picture counts, and most flags are out after a few cells.
    if (own.structure.key !== entry.structure.key && gridDistance(own.signature.grid, entry.signature.grid, SAME_PICTURE) >= SAME_PICTURE) return false;
    const found = compareAlike(own, entry);
    return found !== null && (found.band === 'Twin' || found.distance < SAME_PICTURE);
  });
}

export interface RelativesOptions {
  limit?: number;
  /** Compare with these only. Everything that has been prepared by default. */
  kinds?: readonly ReferenceKind[];
}

/** Real flags that look like this one, the closest first. Results are remembered per document object. */
export function findRelatives(doc: FlagDoc, { limit = 6, kinds }: RelativesOptions = {}): Relative[] {
  return allRelatives(doc, kinds).slice(0, limit);
}

// Look-alikes together

/** Flags with this much between them are one design to the eye. */
const ONE_DESIGN = 0.12;

/** Whether two real flags are the same design, give or take a shade and the proportions. */
function sameDesign(a: Entry, b: Entry): boolean {
  const [p, q] = [a.structure, b.structure];
  if (p.key !== q.key || p.outlines.length !== q.outlines.length) return false;
  if (p.stripes && q.stripes) {
    if (p.stripes.count !== q.stripes.count || p.stripes.edges.some((e, i) => Math.abs(e - q.stripes!.edges[i]!) > 0.04)) return false;
  }
  if (p.outlines.some((hex, i) => compareColors(hex, q.outlines[i]!) === 'different')) return false;
  const colors = compareGround(p.ground, q.ground);
  return colors.kind === 'match' && !colors.far && !symbolDifference(p, b) && gridDistance(a.signature.grid, b.signature.grid) < ONE_DESIGN;
}

export interface RelativeGroup {
  band: Band;
  /** Flags of one design, never empty: an exact match, then nations, territories, regions and cities. */
  members: Relative[];
  /** The reasons that hold for the whole group. A member's own reasons may say more. */
  reasons: string[];
}

const isRomaniaAndChad = (flags: readonly Relative[]) => flags.length === 2 && flags.map((r) => r.id).sort().join() === 'chad,romania';

function finish(band: Band, found: Relative[]): RelativeGroup {
  const members = [...found].sort((a, b) => Number(b.score === 1) - Number(a.score === 1) || betterKnown(a, b) || b.score - a.score);
  // That pair is always named in the same order, whichever of the two is a hair closer.
  if (isRomaniaAndChad(members) && members[0]!.id === 'chad') members.reverse();
  const first = members[0]!;
  const reasons = first.reasons.filter((reason) => members.every((m) => m.reasons.includes(reason)));
  if (!reasons.length) reasons.push(first.reasons[0]!);
  if (members.length > 1 && !reasons.some((r) => r.startsWith('Our drawing')) && members.every((m) => m.reasons.some((r) => r.startsWith('Our drawing')))) {
    reasons.push('Our drawings of these flags are simplified.');
  }
  return { band, members, reasons };
}

function gather(found: readonly Relative[], limit = Infinity): RelativeGroup[] {
  const entryOf = new Map(entries.map((e) => [e.flag.id, e]));
  const groups: Relative[][] = [];
  for (const r of found) {
    const entry = entryOf.get(r.id)!;
    const group = groups.find(([first]) => first!.band === r.band && sameDesign(entryOf.get(first!.id)!, entry));
    if (group) group.push(r);
    else if (groups.length < limit) groups.push([r]);
  }
  return groups.map((g) => finish(g[0]!.band, g));
}

/** Like `findRelatives`, with flags of one design and one band gathered into one result. `limit` counts results. */
export const groupRelatives = (doc: FlagDoc, { limit = 6, kinds }: RelativesOptions = {}): RelativeGroup[] =>
  gather(allRelatives(doc, kinds), limit);

export interface Verdict {
  /** The plain fact. Always shown. */
  fact: string;
  /** The dry remark that may follow it. */
  dryLine: string;
  /** The first flags the fact names, at most two. */
  flags: Relative[];
  /** For telling which of two verdicts is about a closer flag: 0 when there is no match, then by band and score. */
  closeness: number;
}

/** The one-line answer under the flag. */
export function verdict(doc: FlagDoc, { kinds }: Pick<RelativesOptions, 'kinds'> = {}): Verdict {
  const relatives = allRelatives(doc, kinds);
  // Every twin counts, also one in a shade so different that it stands on its own in the list.
  const twins = gather(relatives.filter((r) => r.band === 'Twin')).flatMap((g) => g.members);
  const [first, second] = twins;
  if (first) {
    return {
      fact: `Very close to ${nameSeveral(twins)}.`,
      dryLine: !second ? `${capitalized(first.name)} got there first.` : isRomaniaAndChad(twins) ? 'They have already discussed this.' : 'It is a popular arrangement.',
      flags: twins.slice(0, 2),
      closeness: 2 + Math.max(...twins.map((r) => r.score)),
    };
  }
  const [cousins] = gather(relatives.filter((r) => r.band === 'Close cousin'), 1);
  if (cousins) {
    const closest = cousins.members[0]!;
    return {
      fact: `No exact match. Closest: ${nameInFull(closest)}.`,
      dryLine: 'The family resemblance is noticeable.',
      flags: [closest],
      closeness: 1 + Math.max(...cousins.members.map((r) => r.score)),
    };
  }
  return { fact: 'No close match in our set.', dryLine: 'You may have invented something.', flags: [], closeness: 0 };
}
