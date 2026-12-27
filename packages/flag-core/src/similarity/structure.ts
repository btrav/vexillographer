import { flagBox } from '../geometry';
import { detectLayout, type LayoutId } from '../layouts';
import { tinctureOf } from '../heraldry/tinctures';
import { hexToOklab, nearestSwatch } from '../palette';
import { chargePlacements } from '../render';
import type { Charge, Field, FlagDoc, Overlay } from '../schema';

/** Copies of one symbol, whichever groups they come from. */
export interface SymbolTally {
  kind: string;
  count: number;
  /** Color of the largest group. */
  hex: string;
  size: number;
  /** Average position, as fractions of the flag. */
  x: number;
  y: number;
}

/** How a flag is built, reduced to what one would say when comparing two of them. */
export interface Structure {
  /** Same key means same arrangement of parts, so `ground` can be compared part by part. */
  key: string;
  layout: LayoutId | null;
  /** Direction and boundaries (0 to 1) of the stripes, when the ground is striped. */
  stripes: { orientation: 'horizontal' | 'vertical'; count: number; edges: number[]; wavy: boolean } | null;
  /** True when the ground is nothing but stripes, so that it can be read backward. */
  onlyStripes: boolean;
  /** Colors of the parts, in order: field, overlays, and on a plain field the main symbol. */
  ground: string[];
  /** Edging color of each edged overlay. */
  outlines: string[];
  symbols: SymbolTally[];
  aspect: number;
}

/** From this many stripes on, a flag reads as "striped": the colors matter, not the exact count. */
const MANY = 7;

/** Charges whose id starts like this are pieces of the ground (see `ground` in reference/encode.ts). */
const isGroundPiece = (id: string) => id.startsWith('part-ground') || id.startsWith('part-triangle');

/** Stripes with neighbors of one color merged, as [hex, weight]. Null when the field is not striped. */
function stripeRuns(doc: FlagDoc): { orientation: 'horizontal' | 'vertical'; runs: Array<[string, number]> } | null {
  const { field, overlays } = doc;
  const band = overlays.length === 1 && !doc.overlays[0]!.fimbriation ? overlays[0]! : undefined;
  let orientation: 'horizontal' | 'vertical';
  let raw: Array<[string, number]>;
  if (field.type === 'stripes') {
    orientation = field.orientation;
    raw = Array.from({ length: field.count }, (_, i) => [doc.palette[field.colors[i % field.colors.length]!]!, field.weights?.[i] ?? 1]);
  } else if (field.type === 'plain' && (band?.type === 'fess' || band?.type === 'pale') && !band.region) {
    // A plain field with one straight band is the same flag as three stripes.
    orientation = band.type === 'fess' ? 'horizontal' : 'vertical';
    const center = band.type === 'fess' ? band.y : band.x;
    const [from, to] = [Math.max(0, center - band.width / 2), Math.min(1, center + band.width / 2)];
    const outer = doc.palette[field.colors[0]]!;
    raw = [[outer, from], [doc.palette[band.color]!, to - from], [outer, 1 - to]];
  } else {
    return null;
  }
  const runs: Array<[string, number]> = [];
  for (const [hex, weight] of raw) {
    if (weight <= 1e-6) continue;
    const last = runs.at(-1);
    if (last && last[0] === hex) last[1] += weight;
    else runs.push([hex, weight]);
  }
  return { orientation, runs };
}

function overlayKey(o: Overlay): string {
  const where = o.type !== 'canton' && o.region ? '@canton' : '';
  switch (o.type) {
    case 'bend':
      return `${o.type}:${o.direction}`;
    case 'chevron':
    case 'pile':
      return `${o.type}:${o.from}${where}`;
    case 'hoist-band':
      return o.serration ? 'serrated-hoist-band' : o.type;
    default:
      return o.type + where;
  }
}

const fieldKey = (field: Field): string => {
  switch (field.type) {
    case 'diagonal':
      return `diagonal:${field.direction}`;
    case 'corner-rays':
      return `corner-rays:${field.corner}:${field.colors.length}`;
    default:
      return field.type;
  }
};

/** The ready-made pair of moon and star counts as a moon and a star, as when they are placed one by one. */
function separate(c: Charge, box: { w: number; h: number }): Charge[] {
  if (c.charge !== 'crescent-star') return [c];
  const turn = (c.rotation * Math.PI) / 180;
  const at = (offset: number) => ({ x: c.x + (Math.cos(turn) * offset * c.size * box.h) / box.w, y: c.y + Math.sin(turn) * offset * c.size });
  return [
    { ...c, ...at(-0.04), charge: 'crescent', size: c.size * 0.92, colors: [c.colors[0]!] },
    { ...c, ...at(0.27), charge: 'star-5', size: c.size * 0.42, colors: [c.colors[1] ?? c.colors[0]!] },
  ];
}

function tally(doc: FlagDoc): SymbolTally[] {
  const box = flagBox(doc);
  const byKind = new Map<string, SymbolTally & { weight: number }>();
  for (const c of doc.charges.flatMap((charge) => separate(charge, box))) {
    if (c.id.startsWith('part-')) continue;
    const copies = chargePlacements(c, box);
    const x = copies.reduce((sum, p) => sum + p.x / box.w, 0);
    const y = copies.reduce((sum, p) => sum + p.y / box.h, 0);
    const weight = copies.length * c.size ** 2;
    const hex = doc.palette[c.colors[0]!]!;
    const old = byKind.get(c.charge);
    if (!old) {
      byKind.set(c.charge, { kind: c.charge, count: copies.length, hex, size: c.size, x: x / copies.length, y: y / copies.length, weight });
      continue;
    }
    const count = old.count + copies.length;
    byKind.set(c.charge, {
      kind: c.charge, count,
      hex: weight > old.weight ? hex : old.hex,
      size: Math.max(old.size, c.size),
      x: (old.x * old.count + x) / count,
      y: (old.y * old.count + y) / count,
      weight: Math.max(weight, old.weight),
    });
  }
  // An emblem put together from pieces only is still an emblem: its flag is not a plain field.
  const [piece] = doc.charges.filter((c) => c.id.startsWith('part-') && !isGroundPiece(c.id));
  if (piece && !byKind.size) return [{ kind: 'pieces', count: 1, hex: doc.palette[piece.colors[0]!]!, size: piece.size, x: piece.x, y: piece.y }];
  return [...byKind.values()].sort((a, b) => b.weight - a.weight).map(({ weight: _, ...t }) => t);
}

export function structure(doc: FlagDoc): Structure {
  const color = (ref: number) => doc.palette[ref]!;
  const symbols = tally(doc);
  const striped = stripeRuns(doc);
  const pieces = doc.charges.filter((c) => isGroundPiece(c.id));
  // `stripeRuns` has already used up a lone fess or pale.
  const overlays = striped && doc.field.type === 'plain' ? [] : doc.overlays;

  const keys: string[] = [];
  let ground: string[];
  let stripes: Structure['stripes'] = null;
  if (striped && striped.runs.length > 1) {
    const { orientation, runs } = striped;
    const total = runs.reduce((sum, [, w]) => sum + w, 0);
    let at = 0;
    const edges = runs.slice(0, -1).map(([, w]) => (at += w) / total);
    const wavy = doc.field.type === 'stripes' && doc.field.wave !== undefined;
    stripes = { orientation, count: runs.length, edges, wavy };
    const hexes = runs.map(([hex]) => hex);
    ground = runs.length >= MANY ? [...new Set(hexes)] : hexes;
    // Many stripes in two colors and many in three cannot be compared color by color.
    keys.push(`${wavy ? 'wavy-' : ''}${orientation}-${runs.length >= MANY ? `many-in-${ground.length}` : runs.length}`);
  } else {
    ground = striped ? [striped.runs[0]![0]] : doc.field.colors.map(color);
    keys.push(striped ? 'plain' : fieldKey(doc.field));
  }
  for (const o of overlays) {
    keys.push(overlayKey(o));
    ground.push(color(o.color));
  }
  if (keys.length === 1 && keys[0] === 'plain' && symbols.length && !pieces.length) {
    keys.push('symbol');
    ground.push(symbols[0]!.hex);
  }
  // Each arrangement of loose pieces is a layout of its own.
  if (pieces.length) keys.push(`pieces:${pieces.map((p) => [p.x, p.y, p.size, p.rotation].map((n) => n.toFixed(2)).join(' ')).join(',')}`);

  return {
    key: keys.join('+'),
    layout: pieces.length ? null : detectLayout(doc),
    stripes,
    onlyStripes: stripes !== null && overlays.length === 0 && !pieces.length,
    ground,
    outlines: overlays.flatMap((o) => (o.fimbriation ? [color(o.fimbriation.color)] : [])),
    symbols,
    aspect: doc.ratio.w / doc.ratio.h,
  };
}

interface Tone {
  lab: readonly [number, number, number];
  family: string;
  name: string;
}
const tones = new Map<string, Tone>();
function tone(hex: string): Tone {
  let t = tones.get(hex);
  if (!t) {
    // Free color picking can produce any number of colors in one visit.
    if (tones.size > 4000) tones.clear();
    const swatch = nearestSwatch(hex);
    t = { lab: hexToOklab(hex), family: swatch.family, name: tinctureOf(hex).colorName };
    tones.set(hex, t);
  }
  return t;
}

/** Everyday name, the same one the rest of the interface uses: "light blue", "gray". */
export const colorName = (hex: string): string => tone(hex).name;
/** Broad name: "blue" for any blue. Colors outside the palette's families (gray, pink, brown, tan) keep their own. */
export const colorFamily = (hex: string): string => {
  const { name, family } = tone(hex);
  return /gray|pink|brown|tan$/.test(name) ? name : family;
};

export type ColorMatch = 'same' | 'shade' | 'far-shade' | 'different';

/** Whether two colors would be called the same, a shade apart, or different. */
export function compareColors(a: string, b: string): ColorMatch {
  if (a === b) return 'same';
  const [p, q] = [tone(a), tone(b)];
  const d = Math.hypot(p.lab[0] - q.lab[0], p.lab[1] - q.lab[1], p.lab[2] - q.lab[2]);
  if (d < 0.03) return 'same';
  if (p.family === q.family) return d > 0.42 ? 'far-shade' : 'shade';
  return d < 0.09 ? 'shade' : 'different';
}
