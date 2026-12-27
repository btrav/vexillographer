import { withoutHidden } from '../edit';
import { FLAG_HEIGHT, flagBox } from '../geometry';
import type { Box } from '../path';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { breakpoints } from './breakpoints';

export interface ConstructionOptions {
  /** Label size in shape coordinates (the flag is 200 tall). Raise it when the sheet is shown small. */
  fontSize?: number;
}

/** One dimension label, placed so that it overlaps no other. All positions are in shape coordinates. */
export interface ConstructionLabel {
  /** The span it measures, in flag units. */
  from: number;
  to: number;
  text: string;
  /** Anchor of the text (its baseline) and the space it takes up. */
  x: number;
  y: number;
  anchor: 'middle' | 'end';
  box: Box;
  /** Thin line from the span to a label that did not fit beside it. */
  leader?: Array<[x: number, y: number]>;
}

export interface ConstructionColor {
  term: string;
  hex: string;
}

export interface ConstructionSheet {
  /** Breakpoints in flag units: 0 at the hoist or top, up to the flag's length or height. */
  xs: number[];
  ys: number[];
  /** Size of one flag unit in shape coordinates. */
  unit: number;
  /** True when every breakpoint falls on a whole unit. */
  exact: boolean;
  /** Labels above the flag, from the hoist, and to its left, from the top. */
  xLabels: ConstructionLabel[];
  yLabels: ConstructionLabel[];
  /** Overall length and height. Left out for a side that has a single span, which already says it. */
  totals: { x?: ConstructionLabel; y?: ConstructionLabel };
  /** Distance of the dimension lines from the flag: above it (x) and to its left (y). */
  lines: { x: number; y: number; totalX: number; totalY: number };
  /** Measurements that do not run along an edge, as sentences. */
  notes: string[];
  colors: ConstructionColor[];
  fontSize: number;
  /** Everything above, flag included. */
  bounds: Box;
}

/** Tallest flag, in units, that is tried when looking for whole numbers. */
const MAX_UNITS = 300;
const isWhole = (n: number) => Math.abs(n - Math.round(n)) < 1e-6 * Math.max(1, n);

/**
 * Number of units in the flag's height: the fewest that make every length whole. When some lengths
 * cannot be whole (a slanted band rarely is), the fewest that suit as many as possible.
 */
function unitsPerHeight(lengths: number[]): { units: number; exact: boolean } {
  let units = 1;
  let best = 0;
  for (let n = 1; n <= MAX_UNITS && best < lengths.length; n++) {
    const fits = lengths.filter((l) => isWhole(l * n)).length;
    if (fits > best) [units, best] = [n, fits];
  }
  const exact = best === lengths.length;
  // Coarse units would leave little but decimals.
  return { units: exact || units >= 10 ? units : units * Math.ceil(10 / units), exact };
}

function format(value: number, units: number): string {
  if (isWhole(value)) return String(Math.round(value));
  let digits = units < 30 ? 2 : 1;
  while (Number(value.toFixed(digits)) === 0 && digits < 6) digits++;
  return String(Number(value.toFixed(digits)));
}

interface Placed {
  from: number;
  to: number;
  text: string;
  at: number;
  moved: boolean;
}

/**
 * Place labels along one axis. A label that fits inside its span is centered there. The others go to a
 * second row, spread out in order so that neither they nor their leader lines cross. Long runs
 * of equal narrow spans share one label ("13 × 1").
 */
function place(points: number[], unit: number, size: (text: string) => number, gap: number, units: number): Placed[] {
  const spans = points.slice(1).map((to, i) => ({ from: points[i]!, to, text: format(to - points[i]!, units), narrow: false }));
  for (const s of spans) s.narrow = size(s.text) + gap > (s.to - s.from) * unit;

  const out: Placed[] = [];
  for (let i = 0; i < spans.length; ) {
    const s = spans[i]!;
    let end = i + 1;
    while (s.narrow && end < spans.length && spans[end]!.text === s.text && spans[end]!.narrow) end++;
    const run = end - i >= 3;
    const to = run ? spans[end - 1]!.to : s.to;
    const text = run ? `${end - i} × ${s.text}` : s.text;
    out.push({ from: s.from, to, text, at: ((s.from + to) / 2) * unit, moved: size(text) + gap > (to - s.from) * unit });
    i = run ? end : i + 1;
  }

  // Push overlapping neighbors apart, keeping each cluster centered on the spans it belongs to.
  const clusters: Array<{ items: Placed[]; start: number; length: number }> = [];
  for (const item of out.filter((p) => p.moved)) {
    const length = size(item.text) + gap;
    let cluster = { items: [item], start: item.at - length / 2, length };
    for (let last = clusters.at(-1); last && last.start + last.length > cluster.start; last = clusters.at(-1)) {
      clusters.pop();
      const items = [...last.items, ...cluster.items];
      const total = last.length + cluster.length;
      const center = items.reduce((sum, p) => sum + p.at, 0) / items.length;
      cluster = { items, start: center - total / 2, length: total };
    }
    clusters.push(cluster);
  }
  const spread = new Map<Placed, number>();
  for (const { items, start } of clusters) {
    let edge = start;
    for (const p of items) {
      const length = size(p.text) + gap;
      spread.set(p, edge + length / 2);
      edge += length;
    }
  }
  return out.map((p) => ({ ...p, at: spread.get(p) ?? p.at }));
}

/** The measurements of a flag, in whole flag units where possible, with every label already placed. */
export function constructionSheet(doc: FlagDoc, { fontSize = 10 }: ConstructionOptions = {}): ConstructionSheet {
  doc = withoutHidden(doc);
  const flag = flagBox(doc);
  const points = breakpoints(doc);
  const { units, exact } = unitsPerHeight([...points.ys, ...points.xs, ...points.thicknesses.map((t) => t.size)]);
  const unit = FLAG_HEIGHT / units;
  const toUnits = (p: number) => (isWhole(p * units) ? Math.round(p * units) : p * units);
  const xs = points.xs.map(toUnits);
  const ys = points.ys.map(toUnits);

  // The mono faces of the drawing are 0.6 em wide; the line box holds digits, which have no descenders.
  const textWidth = (text: string) => text.length * fontSize * 0.6;
  const cap = fontSize * 0.75;
  const pad = fontSize * 0.4;
  const tick = fontSize * 0.4;
  const row = cap + fontSize * 1.1;

  const line = fontSize * 1.4;
  const xPlaced = place(xs, unit, textWidth, pad, units);
  const yPlaced = place(ys, unit, () => cap, pad, units);

  const xLabels = xPlaced.map(({ from, to, text, at, moved }): ConstructionLabel => {
    const near = -line - pad;
    const y = moved ? near - row : near;
    const width = textWidth(text);
    const middle = ((from + to) / 2) * unit;
    return {
      from, to, text, x: at, y, anchor: 'middle',
      box: { x: at - width / 2, y: y - cap, w: width, h: cap },
      ...(moved ? { leader: [[middle, -line], [middle, near - cap], [at, y + pad * 0.5]] } : {}),
    };
  });
  const nearWidth = Math.max(0, ...yPlaced.filter((p) => !p.moved).map((p) => textWidth(p.text)));
  const yLabels = yPlaced.map(({ from, to, text, at, moved }): ConstructionLabel => {
    const near = -line - tick - pad;
    const x = moved ? near - nearWidth - fontSize * 1.2 : near;
    const width = textWidth(text);
    const middle = ((from + to) / 2) * unit;
    return {
      from, to, text, x, y: at + cap / 2, anchor: 'end',
      box: { x: x - width, y: at - cap / 2, w: width, h: cap },
      ...(moved ? { leader: [[-line, middle], [near - nearWidth, middle], [x + pad * 0.5, at]] } : {}),
    };
  });

  // The overall sizes go on a second pair of lines, clear of every label.
  const top = Math.min(...xLabels.map((l) => l.box.y));
  const left = Math.min(...yLabels.map((l) => l.box.x));
  const lines = { x: line, y: line, totalX: fontSize * 0.8 - top, totalY: fontSize * 0.8 - left };
  const totals: ConstructionSheet['totals'] = {};
  if (xs.length > 2) {
    const text = format(xs.at(-1)!, units);
    const y = -lines.totalX - pad;
    const width = textWidth(text);
    totals.x = { from: 0, to: xs.at(-1)!, text, x: flag.w / 2, y, anchor: 'middle', box: { x: (flag.w - width) / 2, y: y - cap, w: width, h: cap } };
  }
  if (ys.length > 2) {
    const text = format(ys.at(-1)!, units);
    const x = -lines.totalY - tick - pad;
    const width = textWidth(text);
    totals.y = { from: 0, to: ys.at(-1)!, text, x, y: (flag.h + cap) / 2, anchor: 'end', box: { x: x - width, y: (flag.h - cap) / 2, w: width, h: cap } };
  }

  const boxes = [flag, ...[...xLabels, ...yLabels, totals.x, totals.y].flatMap((l) => (l ? [l.box] : []))];
  const x0 = Math.min(...boxes.map((b) => b.x)) - fontSize;
  const y0 = Math.min(...boxes.map((b) => b.y)) - fontSize;
  const x1 = Math.max(...boxes.map((b) => b.x + b.w)) + fontSize;
  const y1 = Math.max(...boxes.map((b) => b.y + b.h)) + fontSize;

  return {
    xs, ys, unit, exact, xLabels, yLabels, totals, lines,
    notes: points.thicknesses.map((t) => t.text(format(t.size * units, units))),
    colors: colorsOf(doc),
    fontSize,
    bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
  };
}

/** Every part with its color. Groups of the same charge in the same color share a line. */
function colorsOf(doc: FlagDoc): ConstructionColor[] {
  const rows = new Map<string, ConstructionColor & { groups: number }>();
  for (const { term, hex, kind } of listParts(doc)) {
    const name = kind === 'charge' ? term.replace(/ \d+$/, '') : term;
    const key = `${kind} ${name} ${hex}`;
    const row = rows.get(key);
    if (row) row.groups++;
    else rows.set(key, { term: name, hex, groups: 1 });
  }
  return [...rows.values()].map(({ term, hex, groups }) => ({ term: groups > 1 ? `${term} (${groups} groups)` : term, hex }));
}
