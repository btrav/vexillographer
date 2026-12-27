/**
 * Reads a document the way a herald would: a field, the large shapes on it (with whatever lies on
 * them) and the loose symbols. The blazon and the plain description are both written from this.
 */
import { withoutHidden } from '../edit';
import { getCharge } from '../charges';
import { flagBox, overlayBox } from '../geometry';
import { EDGING_SHARE } from '../stripes';
import { chargePlacements } from '../render';
import type { Charge, DiagonalDirection, FlagDoc, Overlay } from '../schema';
import { coverage, type Coverage } from './coverage';
import type { GlossaryKey } from './glossary';
import { tinctureOf } from './tinctures';
import { an, list, numberWord, unique } from './words';

/** A color together with the part it belongs to. */
export interface Paint {
  hex: string;
  layerId: string;
}

export interface Band extends Paint {
  /** Share of the flag's height or width. */
  share: number;
}

/** Plain wording for a shape. */
export interface Plain {
  one: string;
  many: string;
  gloss: string;
}

export interface Position {
  text: string;
  term?: GlossaryKey;
  plain: string;
}

/** Symbols of one kind and color that are named together. */
export interface Group extends Paint {
  count: number;
  noun: string;
  nouns: string;
  term: GlossaryKey;
  /** "inverted", "fesswise". */
  attitude?: { text: string; term?: GlossaryKey };
  /** Second color, for a symbol painted in two. */
  second?: Paint & { slot: string };
  arrangement?: Position;
  /** Symbols in each level row, from the top, when there is more than one row. */
  rows?: number[];
  position?: Position;
  overall: boolean;
  plain: Plain;
}

/** A large shape: an ordinary, a set of bars, a border or a canton. */
export interface Item extends Paint {
  kind: string;
  count: number;
  noun: string;
  nouns: string;
  term: GlossaryKey;
  /** Follows the noun: " issuant from the hoist". */
  after: Array<{ text: string; term?: GlossaryKey }>;
  edging?: Paint;
  /** A separate edging on the pole side (South Africa). */
  hoistEdging?: Paint;
  /** The same shape again, smaller, on top. */
  nested?: Item;
  /** Laid over a shape named earlier. */
  overall: boolean;
  /** Symbols on the shape, and symbols spread around it. */
  on: Group[];
  between: Group[];
  /** What a canton contains. */
  inside?: Item[];
  plain: Plain;
}

export type FieldReading =
  | { type: 'plain'; paint: Paint }
  | { type: 'halves'; term: GlossaryKey; line?: 'indented' | 'wavy'; paints: [Paint, Paint]; plain: string }
  | { type: 'tierced'; vertical: boolean; bands: Band[]; dividers?: Paint[]; wavy?: true }
  | { type: 'pall'; hoist: Paint; upper: Paint; lower: Paint }
  | { type: 'barry'; vertical: boolean; bands: Band[]; alternating: boolean; wavy?: true }
  | { type: 'quarterly'; paints: Paint[]; simple: boolean; charges: Group[][] }
  | { type: 'per-saltire'; paints: Paint[]; simple: boolean }
  | { type: 'checky'; paints: [Paint, Paint] }
  | { type: 'gyronny'; rays: number; paints: [Paint, Paint] }
  | { type: 'corner-rays'; row: 'upper' | 'lower'; side: 'hoist' | 'fly'; paints: Paint[] };

export interface Anatomy {
  field: FieldReading;
  items: Item[];
  loose: Group[];
  /** The stripes in order, when there are four or more. `items` then starts with bars or a fess made of them, unless they are barry. */
  stripes?: { vertical: boolean; bands: Band[]; wavy?: true };
  /** What the wording leaves out or only roughly covers. */
  gaps: string[];
  /** True when something that matters is missing from the blazon. */
  approximate: boolean;
}

const near = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance;

/** Stripes in order, with touching stripes of one color counted as one. */
function readBands(doc: FlagDoc): Band[] {
  const { field } = doc;
  if (field.type !== 'stripes') return [];
  const weights = field.weights ?? Array.from({ length: field.count }, () => 1);
  const total = weights.reduce((a, b) => a + b, 0);
  const out: Band[] = [];
  weights.forEach((w, i) => {
    const k = i % field.colors.length;
    const hex = doc.palette[field.colors[k]!]!;
    const last = out.at(-1);
    if (last?.hex === hex) last.share += w / total;
    else out.push({ hex, layerId: `field.${k}`, share: w / total });
  });
  return out;
}

const PLAIN: Record<string, Plain> = {
  fess: { one: 'fess', many: 'fesses', gloss: 'a level band across the middle' },
  bar: { one: 'bar', many: 'bars', gloss: 'narrow level bands' },
  pale: { one: 'pale', many: 'pales', gloss: 'an upright band down the middle' },
  pallet: { one: 'pallet', many: 'pallets', gloss: 'narrow upright bands' },
  spanish: { one: 'Spanish fess', many: '', gloss: 'a level band twice as tall as the stripes beside it' },
  canadian: { one: 'Canadian pale', many: '', gloss: 'an upright band twice as wide as the stripes beside it' },
  chief: { one: 'chief', many: '', gloss: 'a band across the top' },
  base: { one: 'base', many: '', gloss: 'a band across the bottom' },
  cross: { one: 'cross', many: 'crosses', gloss: 'upright, with its arms reaching the edges' },
  'nordic-cross': { one: 'Nordic cross', many: '', gloss: 'a cross set toward the pole' },
  saltire: { one: 'saltire', many: '', gloss: 'a diagonal cross' },
  pall: { one: 'pall', many: '', gloss: 'a sideways Y' },
  bend: { one: 'bend', many: '', gloss: 'a diagonal band falling from the top corner by the pole' },
  'bend-sinister': { one: 'bend sinister', many: '', gloss: 'a diagonal band rising from the bottom corner by the pole' },
  border: { one: 'bordure', many: '', gloss: 'a frame around the edge' },
  lozenge: { one: 'lozenge', many: '', gloss: 'a diamond' },
  canton: { one: 'canton', many: '', gloss: 'a box in the upper corner by the pole' },
  'hoist-band': { one: 'hoist band', many: '', gloss: 'an upright bar at the pole' },
  serrated: { one: 'serrated hoist band', many: '', gloss: 'an upright bar at the pole with a zigzag edge' },
  'hoist-triangle': { one: 'hoist triangle', many: '', gloss: 'a triangle at the pole' },
  'hoist-trapezoid': { one: 'hoist trapezoid', many: '', gloss: 'a shape at the pole that narrows to a flat end' },
};

const item = (
  kind: string,
  noun: string,
  term: GlossaryKey,
  paint: Paint,
  more: Partial<Item> = {},
): Item => ({
  kind,
  count: 1,
  noun,
  nouns: `${noun}s`,
  term,
  after: [],
  overall: false,
  on: [],
  between: [],
  plain: PLAIN[kind]!,
  hex: paint.hex,
  layerId: paint.layerId,
  ...more,
});

class Reader {
  readonly gaps: string[] = [];
  approximate = false;
  readonly cov: Coverage;

  constructor(readonly doc: FlagDoc) {
    this.cov = coverage(doc);
  }

  /** Something a herald could not reproduce from the words alone. */
  rough(note: string) {
    this.approximate = true;
    if (!this.gaps.includes(note)) this.gaps.push(note);
  }

  hex = (ref: number) => this.doc.palette[ref]!;

  /** A band laid on a color, from stripes or from a fess or pale overlay. */
  band(vertical: boolean, share: number, paint: Paint): Item {
    if (vertical) {
      if (near(share, 0.5, 0.05)) return item('canadian', 'Canadian pale', 'canadian-pale', paint);
      if (share <= 0.22) return item('pallet', 'pallet', 'pallet', paint, { plain: { ...PLAIN.pallet!, gloss: 'a narrow upright band' } });
      if (share > 0.42) this.rough('Blazon does not say how wide a pale is. This one is wider than usual.');
      return item('pale', 'pale', 'pale', paint);
    }
    if (near(share, 0.5, 0.05)) {
      this.rough('This fess is half the height of the flag. People who study flags call that a Spanish fess, but classic blazon only says fess.');
      return item('fess', 'fess', 'fess', paint, { plain: PLAIN.spanish! });
    }
    if (share <= 0.22) return item('bar', 'bar', 'bar', paint, { plain: { ...PLAIN.bar!, gloss: 'a narrow level band' } });
    if (share > 0.42) this.rough('Blazon does not say how tall a fess is. This one is taller than usual.');
    return item('fess', 'fess', 'fess', paint);
  }

  get wavy(): boolean {
    return this.doc.field.type === 'stripes' && this.doc.field.wave !== undefined;
  }

  /** The stripes as straight ones, with "wavy" added to whatever they turned out to be. */
  stripedField(vertical: boolean): { field: FieldReading; items: Item[] } {
    const { field, items } = this.stripes(vertical);
    if (!this.wavy) return { field, items };
    const edges = (it: Item): Item => ({
      ...it,
      after: [{ text: 'wavy', term: 'wavy' }, ...it.after],
      plain: { ...it.plain, gloss: `${it.plain.gloss}, with wavy edges` },
      ...(it.nested ? { nested: edges(it.nested) } : {}),
    });
    const wavy =
      field.type === 'halves' ? { ...field, line: 'wavy' as const, plain: `${field.plain} with a wavy line between them` }
      : field.type === 'tierced' || field.type === 'barry' ? { ...field, wavy: true as const }
      : field;
    return { field: wavy, items: items.map(edges) };
  }

  stripes(vertical: boolean): { field: FieldReading; items: Item[] } {
    const bands = readBands(this.doc);
    const n = bands.length;
    const shares = bands.map((b) => b.share);
    const even = shares.every((s) => near(s * n, 1, 0.12));
    const uneven = () => this.rough('The stripes are not all the same size, which blazon does not say.');
    const plain = (p: Paint): FieldReading => ({ type: 'plain', paint: p });
    const [a, b, c, d, e] = bands;

    if (n === 1) return { field: plain(a!), items: [] };
    if (n === 2) {
      if (!even && !vertical && shares[0]! <= 0.4) return { field: plain(b!), items: [item('chief', 'chief', 'chief', a!)] };
      if (!even && !vertical && shares[1]! <= 0.4) return { field: plain(a!), items: [item('base', 'base', 'base', b!)] };
      if (!even) uneven();
      const term = vertical ? 'per-pale' : 'per-fess';
      const words = vertical ? 'two upright stripes' : 'two level stripes';
      return { field: { type: 'halves', term, paints: [a!, b!], plain: words }, items: [] };
    }
    const mirrored = bands.every((x, i) => x.hex === bands[n - 1 - i]!.hex && near(x.share, bands[n - 1 - i]!.share, 0.01));
    if (n === 3) {
      if (mirrored) return { field: plain(a!), items: [this.band(vertical, b!.share, b!)] };
      if (!even) uneven();
      return { field: { type: 'tierced', vertical, bands }, items: [] };
    }
    if (n === 5 && !this.wavy && Math.max(b!.share, d!.share) <= EDGING_SHARE * Math.min(a!.share, c!.share, e!.share)) {
      // Thin second and fourth stripes are edging, as on the flags of Botswana and Kenya.
      if (!near(b!.share, d!.share, 0.01)) this.rough('The two thin edgings differ in width, which the wording leaves out.');
      if (mirrored) return { field: plain(a!), items: [{ ...this.band(vertical, c!.share, c!), edging: b! }] };
      return { field: { type: 'tierced', vertical, bands: [a!, c!, e!], dividers: b!.hex === d!.hex ? [b!] : [b!, d!] }, items: [] };
    }
    const alternating = bands.every((x, i) => x.hex === bands[i % 2]!.hex);
    if (alternating) {
      if (!even) uneven();
      if (n % 2 === 0) return { field: { type: 'barry', vertical, bands, alternating }, items: [] };
      const kind = vertical ? 'pallet' : 'bar';
      return { field: plain(a!), items: [item(kind, kind, kind, b!, { count: (n - 1) / 2 })] };
    }
    if (n === 5 && mirrored) {
      const kind = vertical ? 'pale' : 'fess';
      const outer = item(kind, kind, kind, b!);
      outer.nested = item(kind, kind, kind, c!);
      if (!even) uneven();
      return { field: plain(a!), items: [outer] };
    }
    this.rough(`${vertical ? 'Paly' : 'Barry'} normally means two colors by turns. Here each stripe is named in order from the ${vertical ? 'pole' : 'top'}.`);
    if (!even) uneven();
    return { field: { type: 'barry', vertical, bands, alternating }, items: [] };
  }

  field(): { field: FieldReading; items: Item[]; used: Set<string> } {
    const { doc } = this;
    const { field } = doc;
    const used = new Set<string>();
    const paints = field.colors.map((ref, i): Paint => ({ hex: this.hex(ref), layerId: `field.${i}` }));
    const two = paints as [Paint, Paint];
    const whole = doc.overlays.filter((o) => o.type !== 'canton' && o.region === undefined);

    // A pall with a triangle between its arms divides the flag in three.
    const pall = whole.find((o) => o.type === 'pall');
    const triangle = whole.find((o) => o.type === 'hoist-triangle');
    if (pall && triangle) {
      const halves = field.type === 'stripes' && field.orientation === 'horizontal' ? readBands(doc) : field.type === 'plain' ? [paints[0]!, paints[0]!] : [];
      if (halves.length === 1) halves.push(halves[0]!);
      if (halves.length === 2) {
        used.add(pall.id).add(triangle.id);
        this.rough('Classic blazon has no fixed order for a pall lying on its side. The order used here (pole side, top, bottom) is this tool’s own.');
        // The division already says which way the pall faces.
        const y = { ...this.overlay(pall), after: [] };
        if (triangle.fimbriation) {
          const paint = { hex: this.hex(triangle.fimbriation.color), layerId: `${triangle.id}.fimbriation` };
          if (paint.hex !== y.edging?.hex) y.hoistEdging = paint;
        }
        return {
          field: { type: 'pall', hoist: { hex: this.hex(triangle.color), layerId: triangle.id }, upper: halves[0]!, lower: halves[1]! },
          items: [y],
          used,
        };
      }
    }

    const bar = whole[0];
    if (field.type === 'plain' && bar?.type === 'hoist-band' && !bar.fimbriation) {
      const middle = bar.width - (bar.serration?.depth ?? 0) / 2;
      if (bar.serration || near(bar.width, 0.5, 0.03)) {
        used.add(bar.id);
        if (bar.serration) {
          this.rough(
            near(middle, 0.5, 0.03)
              ? 'Blazon does not fix the number of points on an indented line.'
              : 'Blazon does not fix the number of points on an indented line, or say that this one sits nearer the pole.',
          );
        }
        return {
          field: {
            type: 'halves',
            term: 'per-pale',
            ...(bar.serration ? { line: 'indented' as const } : {}),
            paints: [{ hex: this.hex(bar.color), layerId: bar.id }, paints[0]!],
            plain: bar.serration ? 'serrated' : 'two upright stripes',
          },
          items: [],
          used,
        };
      }
    }

    const done = (reading: FieldReading) => ({ field: reading, items: [], used });
    switch (field.type) {
      case 'plain':
        return done({ type: 'plain', paint: paints[0]! });
      case 'stripes':
        return { ...this.stripedField(field.orientation === 'vertical'), used };
      case 'quartered':
        return done({
          type: 'quarterly',
          paints,
          simple: paints[0]!.hex === paints[3]!.hex && paints[1]!.hex === paints[2]!.hex,
          charges: [[], [], [], []],
        });
      case 'per-saltire':
        return done({ type: 'per-saltire', paints, simple: paints[0]!.hex === paints[2]!.hex && paints[1]!.hex === paints[3]!.hex });
      case 'diagonal':
        return done({
          type: 'halves',
          term: field.direction === 'bend' ? 'per-bend' : 'per-bend-sinister',
          paints: two,
          plain: `two halves split by a diagonal that ${field.direction === 'bend' ? 'falls' : 'rises'} from the pole side`,
        });
      case 'checky':
        return done({ type: 'checky', paints: two });
      case 'gyronny': {
        // Blazon starts with the wedge just to the pole side of the top center; the document starts just past it.
        const [past, before] = two;
        if (field.rays === 4) return done({ type: 'quarterly', paints: [before, past, past, before], simple: true, charges: [[], [], [], []] });
        return done({ type: 'gyronny', rays: field.rays, paints: [before, past] });
      }
      case 'corner-rays': {
        // Neighbors of one color read as one ray.
        const rays = paints.filter((p, i) => p.hex !== paints[i - 1]?.hex);
        if (rays.length === 1) return done({ type: 'plain', paint: rays[0]! });
        this.rough('Classic blazon has no fixed wording for bands that fan out from a corner, so this part is plain English. It does not say how wide each one is.');
        const [row, side] = field.corner.split('-') as ['upper' | 'lower', 'hoist' | 'fly'];
        return done({ type: 'corner-rays', row, side, paints: rays });
      }
    }
  }

  overlay(o: Overlay, nested = false): Item {
    const box = overlayBox(this.doc, o);
    const paint: Paint = { hex: this.hex(o.color), layerId: o.id };
    const edging: Partial<Item> = o.fimbriation
      ? { edging: { hex: this.hex(o.fimbriation.color), layerId: `${o.id}.fimbriation` } }
      : {};
    const from = (side: string): Item['after'] => [{ text: 'issuant', term: 'issuant' }, { text: 'from the' }, { text: side, term: side as GlossaryKey }];
    const diagonal = (d: DiagonalDirection) => item(d, d === 'bend' ? 'bend' : 'bend sinister', d, paint, edging);

    switch (o.type) {
      case 'canton':
        return item('canton', 'canton', 'canton', paint, { ...edging, inside: [] });
      case 'cross':
      case 'saltire':
        if (o.type === 'saltire' && o.offset) this.rough('Each arm of the saltire is set to one side of its diagonal, which the wording leaves out.');
        return item(o.type, o.type, o.type, paint, edging);
      case 'nordic-cross':
        if (near(o.x, 0.5, 0.02)) return item('cross', 'cross', 'cross', paint, edging);
        this.rough('Classic heraldry has no single term for an off-center cross. Nordic cross is a flag-studies term.');
        if (o.x > 0.5) this.rough('This cross is set toward the free end, the opposite of the Nordic habit.');
        return item('nordic-cross', 'Nordic cross', 'nordic-cross', paint, {
          ...edging,
          ...(o.x > 0.5 ? { plain: { ...PLAIN['nordic-cross']!, gloss: 'a cross set off center, here toward the free end' } } : {}),
        });
      case 'pall':
        return item('pall', 'pall', 'pall', paint, { ...edging, after: [{ text: 'from the' }, { text: 'hoist', term: 'hoist' }] });
      case 'hoist-triangle': {
        const long = o.depth >= 0.95;
        if (o.depth < 0.6 && !nested) {
          this.rough('On flags this shape is called a hoist triangle. The nearest heraldic term is a pile, which is usually longer and thinner.');
        }
        return item('hoist-triangle', 'pile', 'pile', paint, {
          ...edging,
          after: [...(long ? [{ text: 'throughout', term: 'throughout' as const }] : []), ...from('hoist')],
        });
      }
      case 'hoist-trapezoid':
        this.rough('Heraldry has no name in common use for this shape, so “trapezoid” is plain English.');
        return item('hoist-trapezoid', 'trapezoid', 'hoist-trapezoid', paint, { ...edging, after: from('hoist') });
      case 'pile': {
        const long = o.length >= 0.95;
        const side = { hoist: 'by the pole', fly: 'at the free end', top: 'at the top', bottom: 'at the bottom' }[o.from];
        const point = { hoist: 'free end', fly: 'pole', top: 'bottom', bottom: 'top' }[o.from];
        return item('pile', 'pile', 'pile', paint, {
          ...edging,
          after: [
            ...(o.from === 'bottom' ? [{ text: 'reversed', term: 'reversed' as const }] : []),
            ...(long ? [{ text: 'throughout', term: 'throughout' as const }] : []),
            ...(o.from === 'hoist' || o.from === 'fly' ? from(o.from) : []),
          ],
          plain: { one: 'pile', many: 'piles', gloss: `a ${long ? 'long ' : ''}triangle with its base ${side}, pointing to the ${point}` },
        });
      }
      case 'chevron': {
        const point = { hoist: 'toward the free end', fly: 'toward the pole', top: 'down', bottom: 'up' }[o.from];
        return item('chevron', 'chevron', 'chevron', paint, {
          ...edging,
          after:
            o.from === 'top' ? [{ text: 'reversed', term: 'reversed' }] : o.from === 'bottom' ? [] : from(o.from),
          plain: { one: 'chevron', many: 'chevrons', gloss: `a V shape pointing ${point}` },
        });
      }
      case 'bend':
        return diagonal(o.direction);
      case 'border':
        return item('border', 'bordure', 'bordure', paint, edging);
      case 'hoist-band': {
        this.rough('A bar along the pole has no everyday heraldic name. This says only that a pale has been moved to the hoist.');
        if (o.serration) this.rough('Only the edge toward the fly is indented, and blazon does not fix the number of points.');
        return item(o.serration ? 'serrated' : 'hoist-band', 'pale', 'pale', paint, {
          ...edging,
          after: [
            ...(o.serration ? [{ text: 'indented', term: 'indented' as const }] : []),
            { text: 'at the' },
            { text: 'hoist', term: 'hoist' },
          ],
        });
      }
      case 'lozenge': {
        const full = o.w >= 0.97 && o.h >= 0.97;
        const wide = o.w * box.w > o.h * box.h * 1.02;
        return item('lozenge', 'lozenge', 'lozenge', paint, {
          ...edging,
          after: full ? [{ text: 'throughout', term: 'throughout' }] : wide ? [{ text: 'fesswise', term: 'fesswise' }] : [],
          plain: { one: 'lozenge', many: 'lozenges', gloss: 'a diamond in the center' },
        });
      }
      case 'fess':
      case 'pale': {
        const vertical = o.type === 'pale';
        const at = vertical ? (o as Extract<Overlay, { type: 'pale' }>).x : (o as Extract<Overlay, { type: 'fess' }>).y;
        const [low, high] = [at - o.width / 2, at + o.width / 2];
        if (!vertical && low <= 0.01) return item('chief', 'chief', 'chief', paint, edging);
        if (!vertical && high >= 0.99) return item('base', 'base', 'base', paint, edging);
        const it = { ...this.band(vertical, o.width, paint), ...edging };
        if (near(at, 0.5, 0.03)) return it;
        this.rough(`This ${it.noun} is off center, and the wording gives its place only roughly.`);
        const side = vertical ? (at < 0.5 ? 'hoist' : 'fly') : at < 0.5 ? 'top' : 'bottom';
        const word: GlossaryKey = vertical ? (side as 'hoist' | 'fly') : at < 0.5 ? 'chief' : 'base';
        it.after = vertical ? [{ text: 'toward the' }, { text: word, term: word }] : [{ text: `in ${word}`, term: `in-${word}` as GlossaryKey }];
        it.plain = {
          ...it.plain,
          gloss: `${vertical ? 'an upright' : 'a level'} band toward the ${{ hoist: 'pole', fly: 'free end', top: 'top', bottom: 'bottom' }[side]}`,
        };
        return it;
      }
    }
  }

  /** The same shape, in the same place, but smaller. */
  nests(outer: Overlay, inner: Overlay): boolean {
    const wedge = (o: Overlay) =>
      o.type === 'hoist-triangle' ? { from: 'hoist', length: o.depth } : o.type === 'pile' ? { from: o.from, length: o.length } : null;
    const [p, q] = [wedge(outer), wedge(inner)];
    if (p && q) return p.from === q.from && q.length < p.length;
    if (outer.type !== inner.type || !('width' in outer) || !('width' in inner) || inner.width >= outer.width) return false;
    const place = (o: Overlay) =>
      o.type === 'nordic-cross' || o.type === 'pall' || o.type === 'pale' ? o.x : o.type === 'fess' ? o.y : o.type === 'bend' ? o.direction : 0;
    return outer.type !== 'chevron' && outer.type !== 'border' && outer.type !== 'hoist-band' && place(outer) === place(inner);
  }

  /** Whether one thing lies visibly across another. */
  crosses(id: string, other: string): boolean {
    const own = [`${id}.fimbriation`, id];
    return own.reduce((cells, o) => cells + this.cov.over(o, other) * this.cov.painted(o), 0) > 10;
  }

  items(overlays: readonly Overlay[], before: readonly Item[]): Item[] {
    const out: Item[] = [];
    let last: { overlay: Overlay; item: Item } | undefined;
    for (const o of overlays) {
      if (last && this.nests(last.overlay, o) && !last.item.nested) {
        const inner = this.overlay(o, true);
        if (inner.term === 'pile') {
          this.rough('Blazon has no set way to give the length of a pile, so “shorter” is plain English.');
          inner.noun = 'shorter pile';
          inner.after = [];
        }
        last.item.nested = inner;
        continue;
      }
      const it = this.overlay(o);
      const twin = out.at(-1);
      if (twin && (it.kind === 'bar' || it.kind === 'pallet') && twin.kind === it.kind && twin.hex === it.hex && twin.edging?.hex === it.edging?.hex) {
        twin.count++;
        twin.after = [];
        twin.plain = PLAIN[it.kind]!;
        continue;
      }
      if (it.kind !== 'border' && it.kind !== 'canton') {
        it.overall = [...before, ...out].some((x) => x.kind !== 'border' && x.kind !== 'canton' && this.crosses(o.id, x.layerId));
      }
      out.push(it);
      last = { overlay: o, item: it };
    }
    return out;
  }

  // Symbols

  /** Name and attitude of a symbol, given how far it is turned. */
  naming(c: Charge): Pick<Group, 'noun' | 'nouns' | 'term' | 'attitude' | 'plain'> {
    const turn = ((c.rotation % 360) + 360) % 360;
    /** Degrees away from looking the same as at `at`, for a shape that repeats every `period`. */
    const off = (period: number, at = 0) => Math.min((((turn - at) % period) + period) % period, (((at - turn) % period) + period) % period);
    const is = (period: number, at = 0) => off(period, at) < 3;
    const make = (noun: string, nouns: string, term: GlossaryKey, one: string, many: string, gloss: string, attitude?: Group['attitude']) => ({
      noun, nouns, term, plain: { one, many, gloss }, ...(attitude ? { attitude } : {}),
    });
    const inverted = { text: 'inverted', term: 'inverted' } as const;
    const tilt = (what: string) => {
      this.rough(`The ${what} is turned at an angle that the wording leaves out.`);
      return undefined;
    };

    /** For a figure with one right way up. `normal` is said only when it is that way. */
    const figure = (what: string, normal?: Group['attitude']) => (is(360) ? normal : is(360, 180) ? inverted : tilt(what));

    switch (c.charge) {
      case 'star-5':
      case 'star-6':
      case 'star-7':
      case 'star-8':
      case 'star-12': {
        const points = Number(c.charge.slice('star-'.length));
        const tail = points === 5 ? '' : ` of ${numberWord(points)} points`;
        const period = 360 / points;
        const attitude = is(period) ? undefined : points % 2 && is(period, 180) ? inverted : tilt('mullet');
        return make(`mullet${tail}`, `mullets${tail}`, 'mullet', 'mullet', 'mullets', `${an(numberWord(points))}-pointed star`, attitude);
      }
      case 'disc':
        return make('roundel', 'roundels', 'roundel', 'roundel', 'roundels', 'a filled circle');
      case 'ring':
        return make('annulet', 'annulets', 'annulet', 'annulet', 'annulets', 'a ring');
      case 'crescent': {
        const upright = (t: GlossaryKey & string, gloss: string, attitude?: Group['attitude']) =>
          make(t, `${t}s`, t, t, `${t}s`, gloss, attitude);
        if (is(360)) return upright('decrescent', 'a crescent moon with its horns toward the free end');
        if (is(360, 180)) return upright('increscent', 'a crescent moon with its horns toward the pole');
        if (is(360, 270)) return upright('crescent', 'a crescent moon with its horns up');
        if (is(360, 90)) return upright('crescent', 'a crescent moon with its horns down', { text: 'reversed', term: 'reversed' });
        return upright('crescent', 'a tilted crescent moon', tilt('crescent'));
      }
      case 'sun':
        return make('sun', 'suns', 'sun', 'sun', 'suns', 'a disc with rays', is(22.5) ? undefined : tilt('sun'));
      case 'crescent-star': {
        const [name, horns] =
          is(360) ? (['decrescent', 'toward the free end'] as const)
          : is(360, 180) ? (['increscent', 'toward the pole'] as const)
          : (['crescent', is(360, 270) ? 'up' : 'at an angle'] as const);
        if (!is(360)) this.rough('The star is turned along with the crescent, which the wording leaves out.');
        if (name === 'crescent' && !is(360, 270)) tilt('crescent');
        return make(
          `${name} enclosing a mullet`, `${name}s each enclosing a mullet`, name, `${name} and star`, `${name}s with stars`,
          `a crescent moon with its horns ${horns} and a star between them`,
        );
      }
      case 'rising-sun':
        return make('demi-sun', 'demi-suns', 'demi', 'rising sun', 'rising suns', 'the upper half of a sun with rays', figure('sun'));
      case 'maple-leaf':
        return make('maple leaf', 'maple leaves', 'maple-leaf', 'maple leaf', 'maple leaves', 'a leaf with eleven points', figure('leaf'));
      case 'trefoil':
        return make('trefoil slipped', 'trefoils slipped', 'trefoil', 'trefoil', 'trefoils', 'a clover leaf with a stem', figure('trefoil'));
      case 'fleur-de-lis':
        return make('fleur-de-lis', 'fleurs-de-lis', 'fleur-de-lis', 'fleur-de-lis', 'fleurs-de-lis', 'a stylized lily', figure('fleur-de-lis'));
      case 'conifer':
        return make('fir tree', 'fir trees', 'tree', 'fir tree', 'fir trees', 'a pointed evergreen', figure('tree'));
      case 'tree':
        this.rough('Blazon normally says what kind of tree it is, such as an oak. This one is no particular kind.');
        return make('tree', 'trees', 'tree', 'tree', 'trees', 'a broad, rounded tree', figure('tree'));
      case 'wheat-ear':
        return make('ear of wheat', 'ears of wheat', 'ear-of-wheat', 'ear of wheat', 'ears of wheat', 'one stalk with its grains', figure('ear of wheat'));
      case 'eagle':
        return make('eagle displayed', 'eagles displayed', 'displayed', 'eagle displayed', 'eagles displayed', 'an eagle seen from the front with its wings spread', figure('eagle'));
      case 'bird':
        this.rough('Blazon normally says what kind of bird it is, such as a dove. This one is no particular kind.');
        return make('bird volant', 'birds volant', 'volant', 'bird volant', 'birds volant', 'a bird in flight', figure('bird'));
      case 'fish':
        if (is(360, 90)) return make('fish hauriant', 'fishes hauriant', 'hauriant', 'fish hauriant', 'fish hauriant', 'a fish with its head up');
        return make('fish naiant', 'fishes naiant', 'naiant', 'fish naiant', 'fish naiant', 'a fish swimming toward the pole', figure('fish'));
      case 'scallop':
        return make('escallop', 'escallops', 'escallop', 'escallop', 'escallops', 'a scallop shell', figure('escallop'));
      case 'mountain':
        this.rough('Heraldry has no fixed drawing of a mountain. This one has two peaks, which the wording leaves out.');
        return make('mountain', 'mountains', 'mountain', 'mountain', 'mountains', 'two peaks', figure('mountain'));
      case 'waves':
        this.rough('Heraldry has no word for a short set of wavy bars that stays together, so “set” is plain English.');
        return make('set of three bars wavy couped', 'sets of three bars wavy couped', 'wavy', 'set of bars wavy', 'sets of bars wavy', 'three wavy lines, for water', is(180) ? undefined : tilt('set of bars'));
      case 'ship':
        this.rough('The ships of classic heraldry are old galleys. For a modern sailboat there is no fixed wording.');
        return make('sailboat', 'sailboats', 'sailboat', 'sailboat', 'sailboats', 'a boat with two sails', figure('boat'));
      case 'anchor':
        return make('anchor', 'anchors', 'anchor', 'anchor', 'anchors', 'a ship’s anchor', figure('anchor'));
      case 'tower':
        return make('tower', 'towers', 'tower', 'tower', 'towers', 'a stone tower with battlements', figure('tower'));
      case 'crown':
        this.rough('Heralds tell many kinds of crown apart. This is a plain one with three points, which the wording leaves out.');
        return make('crown', 'crowns', 'crown', 'crown', 'crowns', 'a plain royal crown', figure('crown'));
      case 'key':
        this.rough('Blazon normally says which way the teeth of a key point, for which this wording has no room.');
        return make('key', 'keys', 'key', 'key', 'keys', 'an upright key with its teeth at the bottom', figure('key', { text: 'palewise', term: 'palewise' }));
      case 'sword':
        return make('sword', 'swords', 'sword', 'sword', 'swords', 'a plain sword', figure('sword', { text: 'erect', term: 'erect' }));
      case 'cog':
        return make('cogwheel', 'cogwheels', 'cogwheel', 'cogwheel', 'cogwheels', 'a machine wheel with eight teeth', is(45) ? undefined : tilt('cogwheel'));
      case 'wheel':
        return make('wheel of eight spokes', 'wheels of eight spokes', 'wheel', 'wheel', 'wheels', 'a cart wheel with eight spokes', is(45) ? undefined : tilt('wheel'));
      case 'heart':
        return make('heart', 'hearts', 'heart', 'heart', 'hearts', 'the shape on a playing card', figure('heart'));
      case 'cross':
        if (is(90, 45)) return make('saltire couped', 'saltires couped', 'saltire', 'saltire couped', 'saltires couped', 'an X whose arms stop short of the edges');
        return make('cross couped', 'crosses couped', 'cross-couped', 'cross couped', 'crosses couped', 'a cross whose arms stop short of the edges', is(90) ? undefined : tilt('cross'));
      case 'triangle':
        return make('triangle', 'triangles', 'triangle', 'triangle', 'triangles', 'three equal sides', is(120) ? undefined : is(120, 180) ? inverted : tilt('triangle'));
      case 'diamond':
        return make('lozenge', 'lozenges', 'lozenge', 'lozenge', 'lozenges', 'a diamond', is(180) ? undefined : is(180, 90) ? { text: 'fesswise', term: 'fesswise' } : tilt('lozenge'));
      case 'square':
        if (is(90, 45)) return make('lozenge', 'lozenges', 'lozenge', 'lozenge', 'lozenges', 'a diamond');
        this.rough('A billet is normally an upright rectangle. This one is a square, for which there is no separate word in common use.');
        return make('billet', 'billets', 'billet', 'billet', 'billets', 'a small square', is(90) ? undefined : tilt('billet'));
      default: {
        // A symbol this file does not know yet: use its library name, and say so.
        const term = getCharge(c.charge)?.term.toLowerCase() ?? 'symbol';
        this.rough(`The heraldic wording for “${term}” has not been checked.`);
        return make(term, `${term}s`, 'charge', term, `${term}s`, 'a symbol');
      }
    }
  }

  /** The part a symbol sits wholly on, if any. */
  ground(c: Charge): string | undefined {
    const ids = this.cov.ids.filter((id) => id !== c.id && id !== `${c.id}.1`);
    return ids.find((id) => this.cov.over(c.id, id) >= 0.9);
  }

  groups(charges: readonly Charge[], box: { w: number; h: number }): Array<Group & { ground: string | undefined; points: Array<{ x: number; y: number }> }> {
    const flag = flagBox(this.doc);
    const byLook = new Map<string, Charge[]>();
    for (const c of charges) {
      const look = JSON.stringify([c.charge, c.colors.map(this.hex), c.rotation, Math.round(c.size * 200), this.ground(c)]);
      byLook.set(look, [...(byLook.get(look) ?? []), c]);
    }
    return [...byLook.values()].map((same) => {
      const c = same[0]!;
      const points = same.flatMap((x) => chargePlacements(x, flag).map((p) => ({ x: p.x / box.w, y: p.y / box.h })));
      const second = c.colors[1];
      const slots = getCharge(c.charge)?.slots;
      const group = {
        ...this.naming(c),
        hex: this.hex(c.colors[0]!),
        layerId: c.id,
        count: points.length,
        overall: false,
        ground: this.ground(c),
        points,
        ...(second === undefined ? {} : { second: { hex: this.hex(second), layerId: `${c.id}.1`, slot: slots![1]!.name.toLowerCase() } }),
      };
      return { ...group, ...this.arranged(same, points) };
    });
  }

  arranged(same: readonly Charge[], points: ReadonlyArray<{ x: number; y: number }>): Pick<Group, 'arrangement' | 'rows'> {
    if (points.length < 2) return {};
    const line = (text: string, term: GlossaryKey, plain: string): Pick<Group, 'arrangement'> => ({ arrangement: { text, term, plain } });
    const a = same[0]!.arrangement;
    if (same.length === 1 && a.type === 'ring') {
      if (a.orient === 'outward') this.rough('The symbols in the ring point outward, which the wording leaves out.');
      return line('in annulo', 'in-annulo', 'in a ring');
    }
    if (same.length === 1 && a.type === 'arc') {
      this.rough('Heraldry has no single common term for symbols along part of a circle, so “in an arc” is plain English.');
      return { arrangement: { text: 'in an arc', plain: 'in an arc' } };
    }
    if (same.length === 1 && a.type === 'row') {
      const angle = ((a.angle % 180) + 180) % 180;
      if (angle > 10 && angle < 80) {
        return line('in bend', 'in-bend', 'in a diagonal line');
      }
      if (angle > 100 && angle < 170) return line('in bend sinister', 'in-bend-sinister', 'in a diagonal line');
    }
    const spread = (k: 'x' | 'y') => Math.max(...points.map((p) => p[k])) - Math.min(...points.map((p) => p[k]));
    if (spread('y') < 0.03) return line('in fess', 'in-fess', 'in a level row');
    if (spread('x') < 0.03) return line('in pale', 'in-pale', 'in an upright row');

    // Level rows, centered over one another, are given by their numbers: "three, two and one".
    const rows = new Map<number, number[]>();
    for (const p of points) {
      const y = [...rows.keys()].find((k) => near(k, p.y, 0.02)) ?? p.y;
      rows.set(y, [...(rows.get(y) ?? []), p.x]);
    }
    const mid = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2;
    const ordered = [...rows.entries()].sort((p, q) => p[0] - q[0]).map(([, xs]) => xs);
    const centered = ordered.every((xs) => near(mid(xs), mid(ordered[0]!), 0.03));
    if (centered && points.length > 2 && ordered.some((xs) => xs.length > 1)) return { rows: ordered.map((xs) => xs.length) };
    this.rough('The wording does not say exactly where each symbol goes.');
    return {};
  }

  /** Where a group sits on the flag. Undefined when it is centered. */
  position(points: ReadonlyArray<{ x: number; y: number }>, what: string): Position | undefined {
    const mean = (k: 'x' | 'y') => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2;
    const [x, y] = [mean('x'), mean('y')];
    const column = x < 0.36 ? 'hoist' : x > 0.64 ? 'fly' : '';
    const row = y < 0.36 ? 'upper' : y > 0.64 ? 'lower' : '';
    const end = column === 'hoist' ? 'pole' : 'free end';
    if (column && row) {
      return { text: `in the ${row} ${column}`, term: column, plain: `in the ${row} corner ${column === 'hoist' ? 'by' : 'at'} the ${end}` };
    }
    if (column) return { text: column === 'hoist' ? 'at the hoist' : 'in the fly', term: column, plain: `toward the ${end}` };
    if (row) return row === 'upper' ? { text: 'in chief', term: 'in-chief', plain: 'near the top' } : { text: 'in base', term: 'in-base', plain: 'near the bottom' };
    if (!near(x, 0.5, 0.02)) this.rough(`The ${what} sits a little toward the ${x < 0.5 ? 'pole' : 'free end'}, which the wording leaves out.`);
    else if (!near(y, 0.5, 0.03)) this.rough(`The ${what} sits a little ${y < 0.5 ? 'above' : 'below'} the center, which the wording leaves out.`);
    return undefined;
  }

  /** True when symbols fill every space around a shape evenly. */
  surrounds(it: Item, points: ReadonlyArray<{ x: number; y: number }>): boolean {
    const o = this.doc.overlays.find((x) => x.id === it.layerId);
    const cx = o?.type === 'nordic-cross' ? o.x : 0.5;
    const spaces = (sides: 2 | 4, which: (x: number, y: number) => number) => {
      const counts = Array.from({ length: sides }, () => 0);
      for (const p of points) counts[which(p.x - cx, p.y - 0.5)]!++;
      return counts.every((n) => n > 0) && (sides === 2 || new Set(counts).size === 1);
    };
    switch (it.kind) {
      case 'cross':
      case 'nordic-cross':
        return spaces(4, (x, y) => (x < 0 ? 0 : 1) + (y < 0 ? 0 : 2));
      case 'saltire':
        return spaces(4, (x, y) => (Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 1) : y < 0 ? 2 : 3));
      case 'fess':
      case 'bar':
        return it.count === 1 && !it.after.length && spaces(2, (_, y) => (y < 0 ? 0 : 1));
      case 'pale':
      case 'pallet':
      case 'canadian':
        return it.count === 1 && !it.after.length && spaces(2, (x) => (x < 0 ? 0 : 1));
      case 'bend':
        return spaces(2, (x, y) => (y < x ? 0 : 1));
      case 'bend-sinister':
        return spaces(2, (x, y) => (y < -x ? 0 : 1));
      default:
        return false;
    }
  }

  /** Hand each symbol to the shape it belongs to. Returns those that lie on the bare field. */
  assign(charges: readonly Charge[], items: Item[], box: { w: number; h: number }, quarters?: Group[][]): Group[] {
    const loose: Group[] = [];
    for (const { ground, points, ...group } of this.groups(charges, box)) {
      const all = items.flatMap((it) => (it.nested ? [it.nested, it] : [it]));
      const host = all.find((it) => it.layerId === ground && it.count === 1);
      if (host) {
        if (host.kind === 'fess' || host.kind === 'bar' || host.kind === 'chief' || host.kind === 'base') {
          const spot = this.position(points.map((p) => ({ x: p.x, y: 0.5 })), group.noun);
          if (spot) group.position = spot;
        } else if (host.kind === 'pale' || host.kind === 'pallet' || host.kind === 'canadian') {
          const spot = this.position(points.map((p) => ({ x: 0.5, y: p.y })), group.noun);
          if (spot) group.position = spot;
        }
        host.on.push(group);
        continue;
      }
      const quarter = quarters && ground?.startsWith('field.') ? Number(ground.slice(6)) : -1;
      if (quarters?.[quarter]) {
        quarters[quarter].push(group);
        continue;
      }
      const main = items.find((it) => it.kind !== 'border' && it.kind !== 'canton');
      const bare = all.every((it) => !this.crosses(group.layerId, it.layerId));
      if (main && bare && points.length > 1 && this.surrounds(main, points)) {
        delete group.arrangement;
        delete group.rows;
        main.between.push(group);
        continue;
      }
      group.overall = !bare;
      const spot = this.position(points, group.noun);
      if (spot) group.position = spot;
      loose.push(group);
    }
    return loose;
  }

  /** What a canton holds: shapes drawn in it and symbols that lie wholly within it. */
  fillCanton(canton: Extract<Overlay, { type: 'canton' }>, it: Item, charges: readonly Charge[]): Group[] {
    const flag = flagBox(this.doc);
    const box = { w: canton.w * flag.w, h: canton.h * flag.h };
    it.inside = this.items(this.doc.overlays.filter((o) => o.type !== 'canton' && o.region === canton.id), []);
    return this.assign(charges, it.inside, box);
  }

  read(): Anatomy {
    const { doc } = this;
    const flag = flagBox(doc);
    const { field, items: fromField, used } = this.field();
    const whole = doc.overlays.filter((o) => o.type !== 'canton' && o.region === undefined && !used.has(o.id));
    const cantons = doc.overlays.filter((o) => o.type === 'canton');

    const mains = [...fromField, ...this.items(whole, fromField)];
    const rest = new Set(doc.charges);
    const corner = cantons.map((canton) => {
      const it = this.overlay(canton);
      const inside = [...rest].filter((c) =>
        chargePlacements(c, flag).every((p) => p.x < canton.w * flag.w && p.y < canton.h * flag.h) && !this.sitsOnlyOn(c, fromFieldIds(doc)),
      );
      inside.forEach((c) => rest.delete(c));
      it.on = this.fillCanton(canton, it, inside);
      return it;
    });
    const loose = this.assign([...rest], mains, flag, field.type === 'quarterly' ? field.charges : undefined);

    // Conventional order: the main shapes, then the frame, then the canton.
    const items = [...mains.filter((i) => i.kind !== 'border'), ...mains.filter((i) => i.kind === 'border'), ...corner];
    this.shades();
    const bands = readBands(doc);
    const listed = bands.length > 3 && field.type !== 'tierced' && !fromField[0]?.edging;
    const stripes = listed && doc.field.type === 'stripes' ? { stripes: { vertical: doc.field.orientation === 'vertical', bands, ...(this.wavy ? { wavy: true as const } : {}) } } : {};
    return { field, items, loose, ...stripes, gaps: this.gaps, approximate: this.approximate };
  }

  sitsOnlyOn(c: Charge, ids: ReadonlySet<string>): boolean {
    const ground = this.ground(c);
    return ground !== undefined && ids.has(ground);
  }

  /** Notes about colors: missing names, and shades that share one. */
  shades(): void {
    const hexes = unique(this.usedColors());
    const tinctures = hexes.map((hex) => ({ hex, ...tinctureOf(hex) }));
    for (const t of tinctures) if (t.approximate && t.note) this.rough(t.note);
    const shared = unique(tinctures.map((t) => t.tincture)).filter((name) => tinctures.filter((t) => t.tincture === name).length > 1);
    if (shared.length) this.rough(`Two shades here share one heraldic name (${list(shared)}), because blazon ignores shade.`);
  }

  usedColors(): string[] {
    const { doc } = this;
    return [
      ...doc.field.colors,
      ...doc.overlays.flatMap((o) => (o.fimbriation ? [o.fimbriation.color, o.color] : [o.color])),
      ...doc.charges.flatMap((c) => c.colors),
    ].map(this.hex);
  }
}

const fromFieldIds = (doc: FlagDoc) => new Set(doc.field.colors.map((_, i) => `field.${i}`));

export const readFlag = (doc: FlagDoc): Anatomy => new Reader(withoutHidden(doc)).read();
