import { withoutHidden } from '../edit';
import { REFERENCE_FLAGS, type ReferenceFlag } from '../reference';
import type { FlagDoc } from '../schema';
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
}

interface Look {
  signature: Signature;
  structure: Structure;
}
interface Entry extends Look {
  flag: ReferenceFlag;
}

const look = (doc: FlagDoc): Look => ({ signature: signature(doc), structure: structure(doc) });

const entries: Entry[] = [];
/**
 * Builds the signatures of the reference set, which are then kept. The first query does this by itself;
 * a page that must stay responsive can call it ahead, with a time budget, until it returns true.
 */
export function prepareReference(budgetMs = Infinity): boolean {
  const end = Date.now() + budgetMs;
  while (entries.length < REFERENCE_FLAGS.length) {
    const flag = REFERENCE_FLAGS[entries.length]!;
    entries.push({ flag, ...look(flag.doc) });
    if (Date.now() >= end) break;
  }
  return entries.length === REFERENCE_FLAGS.length;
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
const listed = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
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

function compare(query: Query, entry: Entry): Finding | null {
  const [mine, theirs] = [query.structure, entry.structure];
  const distance = gridDistance(query.signature.grid, entry.signature.grid);
  const symbols = symbolDifference(mine, entry);
  const samePicture = distance < SAME_PICTURE;
  const sameKey = mine.key === theirs.key;
  const relation = sameKey ? compareGround(mine.ground, theirs.ground) : null;

  if (relation?.kind === 'match' || samePicture) {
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
      if (!differences.length && !symbols && distance > 0.2) differences.push('The parts have different sizes.');
      if (relation?.kind === 'match' && relation.far) differences.push('The shades are far apart.');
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
    if (band === 'Close cousin') reasons.push(`Our drawing is simplified: ${lowerFirst(flag.simplificationNote)}`);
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
  // A pixel-for-pixel match comes first even when its band is held down.
  return { id: flag.id, name: flag.name, band, reasons, score: identical ? 1 : low + (high - low) * closeness, doc: flag.doc };
}

const cache = new WeakMap<FlagDoc, readonly Relative[]>();

function allRelatives(doc: FlagDoc): readonly Relative[] {
  doc = withoutHidden(doc);
  const known = cache.get(doc);
  if (known) return known;
  const own = look(doc);
  const query: Query = {
    ...own,
    mirrored: turned(own.signature.grid, 'mirrored'),
    flipped: turned(own.signature.grid, 'flipped'),
    swapped: swappedGrid(doc, own.signature),
  };
  prepareReference();
  const found = entries
    .map((entry) => relate(query, entry))
    .filter((r) => r !== null)
    // Flags that differ only by an emblem we do not draw tie at the top; the complete one goes first.
    .sort((a, b) => b.score - a.score || Number(b.band === 'Twin') - Number(a.band === 'Twin'));
  cache.set(doc, found);
  return found;
}

/** Real flags that look like this one, the closest first. Results are remembered per document object. */
export function findRelatives(doc: FlagDoc, { limit = 6 }: { limit?: number } = {}): Relative[] {
  return allRelatives(doc).slice(0, limit);
}

export interface Verdict {
  /** The plain fact. Always shown. */
  fact: string;
  /** The dry remark that may follow it. */
  dryLine: string;
  /** The flags the fact names, at most two. */
  flags: Relative[];
}

/** The one-line answer under the flag. */
export function verdict(doc: FlagDoc): Verdict {
  const relatives = allRelatives(doc);
  const twins = relatives.filter((r) => r.band === 'Twin').slice(0, 2);
  const [first, second] = twins;
  if (first && second) {
    const oldFriends = [first, second].map((r) => r.id).sort().join() === 'chad,romania';
    // That pair is always named in the same order, whichever of the two is a hair closer.
    const flags = oldFriends && first.id === 'chad' ? [second, first] : twins;
    return {
      fact: `Very close to ${flags[0]!.name} and ${flags[1]!.name}.`,
      dryLine: oldFriends ? 'They have already discussed this.' : 'It is a popular arrangement.',
      flags,
    };
  }
  if (first) return { fact: `Very close to ${first.name}.`, dryLine: `${capitalized(first.name)} got there first.`, flags: [first] };
  const cousin = relatives.find((r) => r.band === 'Close cousin');
  if (cousin) return { fact: `No exact match. Closest: ${cousin.name}.`, dryLine: 'The family resemblance is noticeable.', flags: [cousin] };
  return { fact: 'No close match in our set.', dryLine: 'You may have invented something.', flags: [] };
}
