import { withoutHidden } from '../edit';
import { getCharge } from '../charges';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { isEdging, tinctureClashes } from '../tincture/rule';
import { contrast, outlineFix, type ContrastFinding, type ContrastKind, type Fix } from './contrast';
import { tinctureOf } from './tinctures';
import { list, lower, numberWord, unique } from './words';

export interface Tip {
  id: string;
  /** Plain fact about this flag. */
  observation: string;
  /** Why it can matter. Empty when there is nothing to report. */
  reason: string;
  /** A well-known flag or coat of arms that does the same and gets away with it. */
  exception?: string;
  /** A joke about the design, never about people or places. Show it only in the dry voice. */
  dryLine?: string;
  fix?: Fix;
}

/** Height, in pixels, of the smallest size a flag is commonly shown at. */
const THUMBNAIL = 24;

const colorsOf = (findings: readonly ContrastFinding[]) => findings.map((f) => f.colors.map((c) => tinctureOf(c).colorName));

/** "The saltire (red) sits on the field (blue)", for up to two pairs. The rest come up once these are settled. */
function namePairs(doc: FlagDoc, pairs: ReadonlyArray<readonly [string, readonly string[]]>, verb: string): string {
  const parts = new Map(listParts(doc).map((p) => [p.layerId, p]));
  const name = (id: string) => `the ${lower(parts.get(id)!.term)} (${tinctureOf(parts.get(id)!.hex).colorName})`;
  const clauses = pairs.slice(0, 2).map(([a, others]) => `${name(a)} ${verb} ${list(others.map(name))}`);
  return list(clauses).replace(/^./, (c) => c.toUpperCase());
}
const bothAre = (light: boolean | undefined) => (light ? 'light beside light' : 'dark beside dark');

type Pairs = ReadonlyArray<{ colors: readonly string[] }>;
/**
 * When light blue is a party to every one of these clashes of light with light: the light color it meets in the first.
 * Undefined for all others, white with yellow included.
 */
function skyBlue(found: Pairs): 'white' | 'yellow' | undefined {
  const ids = found.map((f) => f.colors.map((c) => tinctureOf(c)));
  if (!ids.every((all) => all.every((t) => t.light) && all.some((t) => t.swatchId === 'light-blue'))) return undefined;
  return ids[0]!.some((t) => t.swatchId === 'yellow') ? 'yellow' : 'white';
}
const SKY_REASON = 'Light next to dark is easier to see from far away. Heralds count light blue as a color and would let this pass. From a distance it is light.';
const lightNeighbors = (found: Pairs): string =>
  ({
    yellow: 'Rwanda puts light blue beside yellow, and it works.',
    white: 'Argentina puts light blue beside white, and it works.',
    none: 'Vatican City puts yellow beside white, and it works.',
  })[skyBlue(found) ?? 'none'];

/** Merge findings of one kind into a single tip. */
function contrastTip(doc: FlagDoc, kind: ContrastKind, light: boolean | undefined, all: readonly ContrastFinding[]): Tip | undefined {
  const found = all.filter((f) => f.kind === kind && f.light === light);
  if (!found.length) return undefined;
  const overlays = unique(found.filter((f) => f.fix).map((f) => f.layerIds[0]!));
  const observation = unique(found.map((f) => f.message)).join(' ');

  switch (kind) {
    case 'invisible': {
      const first = found.find((f) => f.fix);
      return {
        id: 'invisible',
        observation,
        reason: 'A shape needs a color of its own, or an outline, to show up.',
        dryLine: 'It has vanished into the background.',
        // One outline color cannot suit every case, so fix the first; the rest come up again.
        ...(first?.fix ? { fix: first.fix } : {}),
      };
    }
    case 'tincture-rule': {
      const blackOnRed = colorsOf(found).some(([shape, ...on]) => shape === 'black' && on.includes('red'));
      return {
        id: light ? 'light-on-light' : 'dark-on-dark',
        observation: `${namePairs(doc, found.map((f) => [f.layerIds[0]!, f.layerIds.slice(1)]), 'sits on')}: ${bothAre(light)}.`,
        reason: skyBlue(found)
          ? SKY_REASON
          : 'Light next to dark is easier to see from far away. Heralds call this the rule of tincture: a metal (white or yellow) on a color, or a color on a metal.',
        exception: light
          ? {
              yellow: 'Palau puts a yellow disc on light blue, and it works.',
              white: 'Micronesia puts white stars on light blue, and it works.',
              none: 'The old arms of Jerusalem, gold on silver, are often said to have broken the rule on purpose.',
            }[skyBlue(found) ?? 'none']
          : blackOnRed
            ? 'Bangladesh’s red disc on green breaks the rule and is easy to recognize.'
            : 'Albania’s black eagle on red breaks the rule and looks excellent.',
        dryLine: 'Flags are rarely inspected up close.',
        ...(overlays.length ? { fix: outlineFix(doc, overlays) } : {}),
      };
    }
    case 'low-contrast':
      return {
        id: 'low-contrast',
        observation,
        reason: 'Shapes stand out by brightness first and hue second, most of all when a flag is small or faded.',
        dryLine: 'The colors are getting along a little too well.',
      };
    case 'edging':
      return {
        id: 'edging',
        observation,
        reason: 'An outline helps most when it differs from both the shape and the background.',
        dryLine: 'It is there. You will have to take our word for it.',
      };
    case 'merged-neighbors':
      return {
        id: 'merged-neighbors',
        observation,
        reason: 'Without a change of color there is no line between them.',
        ...(doc.field.type === 'stripes' && doc.field.count === 3 && observation.includes('stripes')
          ? { dryLine: 'This is now a two-stripe flag with ambitions.' }
          : { dryLine: 'The line between them is a matter of faith.' }),
      };
    case 'close-neighbors':
      return {
        id: 'close-neighbors',
        observation,
        reason: 'Colors of the same brightness blur together when a flag is far away, faded or seen by someone who is color-blind.',
        exception: found.some((f) => f.colors.every((c) => tinctureOf(c).light))
          ? lightNeighbors(found)
          : 'Portugal puts green beside red, and it works.',
        dryLine: 'In a black-and-white photograph, this line would not appear.',
      };
  }
}

/**
 * Parts that meet side by side and are both light or both dark, which the check above leaves out: stripes, and shapes
 * that lie partly on their opposite. Symbols on a mix of light and dark are excused, as in heraldry.
 */
function neighborTip(doc: FlagDoc, light: boolean, all: readonly ContrastFinding[]): Tip | undefined {
  const charges = new Set(doc.charges.map((c) => c.id));
  const found = tinctureClashes(doc).filter(
    ({ light: l, layerIds: ids }) =>
      l === light &&
      !ids.every(isEdging) &&
      !ids.some((id) => charges.has(id.split('.')[0]!)) &&
      !all.some((f) => ids.every((id) => f.layerIds.includes(id))),
  );
  if (!found.length) return undefined;
  const bare = unique(found.flatMap((c) => c.layerIds)).filter((id) => doc.overlays.some((o) => o.id === id && !o.fimbriation));
  return {
    id: light ? 'light-beside-light' : 'dark-beside-dark',
    observation: `${namePairs(doc, found.map(({ layerIds: [a, b] }) => [a, [b]]), 'touches')}: ${bothAre(light)}.`,
    reason: skyBlue(found)
      ? SKY_REASON
      : 'Light next to dark is easier to see from far away. Heralds call this the rule of tincture, and are less strict about parts that lie side by side.',
    exception: light ? lightNeighbors(found) : 'Portugal puts green beside red, and it works.',
    dryLine: 'Each was hoping the other would be brighter.',
    ...(bare.length ? { fix: outlineFix(doc, bare) } : {}),
  };
}

function colorTip(doc: FlagDoc): Tip | undefined {
  const count = unique(listParts(doc).map((p) => p.hex.toUpperCase())).length;
  if (count <= 3) return undefined;
  return {
    id: 'color-count',
    observation: `This flag uses ${numberWord(count)} colors.`,
    reason: 'Many flags stop at three, because fewer are easier to remember.',
    exception: 'South Africa’s uses six, and it works.',
    dryLine: `${count > 6 ? 'A few' : 'Three'} of yours are doing most of the work.`,
  };
}

const copies = (c: FlagDoc['charges'][number]) => (c.arrangement.type === 'single' ? 1 : c.arrangement.count);

function chargeTip(doc: FlagDoc): Tip | undefined {
  const total = doc.charges.reduce((sum, c) => sum + copies(c), 0);
  const kinds = unique(doc.charges.map((c) => c.charge)).length;
  if (total <= 12 && kinds <= 2) return undefined;
  return {
    id: 'charge-count',
    observation:
      kinds > 2
        ? `This flag carries ${numberWord(kinds)} different kinds of symbol.`
        : `This flag carries ${numberWord(total)} symbols.`,
    reason: 'One symbol is easier to remember, and to draw from memory, than many.',
    exception:
      total === 50 && kinds === 1
        ? 'Brazil’s flag has 27 stars, and it is easy to recognize.'
        : 'The flag of the United States has 50 stars, and it is easy to recognize.',
    dryLine: 'Whoever sews this flag will have questions.',
  };
}

/** Names of details that shrink to almost nothing when the flag is 24 pixels high. */
function tinyDetails(doc: FlagDoc): string[] {
  const out: string[] = [];
  const parts = new Map(listParts(doc).map((p) => [p.layerId, lower(p.term)]));
  const { field } = doc;
  if (field.type === 'stripes') {
    const weights = field.weights ?? Array.from({ length: field.count }, () => 1);
    const total = weights.reduce((a, b) => a + b, 0);
    const length = field.orientation === 'vertical' ? (THUMBNAIL * doc.ratio.w) / doc.ratio.h : THUMBNAIL;
    if ((Math.min(...weights) / total) * length < 1.5) out.push('the thinnest stripes');
  }
  if (field.type === 'checky') {
    const width = (THUMBNAIL * doc.ratio.w) / doc.ratio.h / field.columns;
    if (Math.min(THUMBNAIL / field.rows, width) < 1.5) out.push('the checks');
  }
  if (field.type === 'gyronny' && field.rays > 24) out.push('the wedges');
  for (const o of doc.overlays) {
    const region = o.type === 'canton' ? undefined : doc.overlays.find((c) => c.id === o.region);
    const height = THUMBNAIL * (region?.type === 'canton' ? region.h : 1);
    const term = parts.get(o.id)!;
    if (o.type === 'hoist-band' && o.serration && height / o.serration.teeth < 1.5) out.push(`the teeth of the ${term}`);
    // The widths of these run along the flag's width or are extents, not thicknesses.
    const thin = 'width' in o && o.type !== 'hoist-band' && o.type !== 'pale' && o.width * height < 1.5;
    if (thin) out.push(`the ${term}`);
    if (o.fimbriation && o.fimbriation.width * height < 0.5) out.push(`the ${term} fimbriation`);
  }
  const plural = (c: FlagDoc['charges'][number]) => {
    const everyday = c.charge.startsWith('star') ? 'star' : (getCharge(c.charge)?.term.toLowerCase() ?? 'symbol');
    return `the ${everyday}${copies(c) > 1 || doc.charges.filter((d) => d.charge === c.charge).length > 1 ? 's' : ''}`;
  };
  for (const c of doc.charges) if (c.size * THUMBNAIL < 3) out.push(plural(c));
  return unique(out);
}

function thumbnailTip(doc: FlagDoc): Tip | undefined {
  const tiny = tinyDetails(doc);
  if (!tiny.length) return undefined;
  return {
    id: 'thumbnail',
    observation: `At thumbnail size (${THUMBNAIL} pixels high), ${list(tiny)} will blur.`,
    reason: 'Flags are often seen tiny, on a screen or at the far end of a field.',
    exception: tiny.length === 1 && tiny[0] === 'the stars'
      ? 'The stars of the United States blur too, and the flag is still easy to recognize.'
      : 'The small lettering on Brazil’s flag blurs too, and the flag is still easy to recognize.',
    dryLine: 'At that size, detail is mostly a rumor.',
  };
}

/** Suggestions about the design, most useful first. Never empty. */
export function tips(doc: FlagDoc): Tip[] {
  doc = withoutHidden(doc);
  const found = contrast(doc);
  const all = [
    contrastTip(doc, 'invisible', undefined, found),
    contrastTip(doc, 'tincture-rule', false, found),
    contrastTip(doc, 'tincture-rule', true, found),
    contrastTip(doc, 'low-contrast', undefined, found),
    contrastTip(doc, 'edging', undefined, found),
    contrastTip(doc, 'merged-neighbors', undefined, found),
    contrastTip(doc, 'close-neighbors', undefined, found),
    neighborTip(doc, false, found),
    neighborTip(doc, true, found),
    colorTip(doc),
    chargeTip(doc),
    thumbnailTip(doc),
  ].filter((t) => t !== undefined);
  return all.length
    ? all
    : [{ id: 'nothing', observation: 'Nothing to report. The colors are few and easy to tell apart.', reason: '' }];
}
