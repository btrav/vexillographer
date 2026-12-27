import { flagBox } from '../geometry';
import { num } from '../path';
import { shapes } from '../render';
import type { FlagDoc } from '../schema';
import { constructionSheet, type ConstructionLabel, type ConstructionSheet } from './sheet';

const INK = '#1A1A1A';
const DIMENSION = '#A3006B';
const DIMENSION_TEXT = '#7A0050';
const PAPER = '#FFFFFF';
/** An exported sheet cannot bring a font along, so it names those that systems have. All are about 0.6 em wide. */
const FONT = "Menlo, 'DejaVu Sans Mono', 'Liberation Mono', 'Courier New', monospace";
/** Strength of the flag's colors on the sheet. */
const TINT = 0.22;
const CAPTION = 'Measured in flag units, the way official flag specifications are drawn.';

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The color at 22% over white, as an opaque fill, so that parts still hide what lies beneath them. */
const tint = (hex: string) =>
  `#${[1, 3, 5]
    .map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * TINT).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();

const line = (x1: number, y1: number, x2: number, y2: number) => `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;

function dimensions({ xs, ys, unit, xLabels, yLabels, totals, lines, fontSize }: ConstructionSheet): string {
  const tick = fontSize * 0.4;
  const horizontal = (points: number[], y: number) =>
    line(points[0]! * unit, -y, points.at(-1)! * unit, -y) + points.map((x) => line(x * unit, -y - tick, x * unit, -y + tick)).join('');
  const vertical = (points: number[], x: number) =>
    line(-x, points[0]! * unit, -x, points.at(-1)! * unit) + points.map((y) => line(-x - tick, y * unit, -x + tick, y * unit)).join('');

  let d = horizontal(xs, lines.x) + vertical(ys, lines.y);
  if (totals.x) d += horizontal([0, xs.at(-1)!], lines.totalX);
  if (totals.y) d += vertical([0, ys.at(-1)!], lines.totalY);
  const labels = [...xLabels, ...yLabels, totals.x, totals.y].filter((l): l is ConstructionLabel => l !== undefined);
  const leaders = labels
    .flatMap((l) => (l.leader ? [`M${l.leader.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}`] : []))
    .join('');
  const text = labels.map((l) => `<text x="${num(l.x)}" y="${num(l.y)}" text-anchor="${l.anchor}">${l.text}</text>`).join('');
  return (
    `<path d="${d}" fill="none" stroke="${DIMENSION}" vector-effect="non-scaling-stroke"/>` +
    (leaders ? `<path d="${leaders}" fill="none" stroke="${DIMENSION}" stroke-width="0.75" stroke-opacity="0.7" vector-effect="non-scaling-stroke"/>` : '') +
    `<g font-family="${FONT}" font-size="${num(fontSize)}" fill="${DIMENSION_TEXT}">${text}</g>`
  );
}

function drawing(doc: FlagDoc, sheet: ConstructionSheet): string {
  const { w, h } = flagBox(doc);
  const parts = shapes(doc)
    .map((s) => `<path d="${s.d}" fill="${tint(s.fill)}" stroke="${INK}" vector-effect="non-scaling-stroke"/>`)
    .join('');
  // A nested svg clips charges that reach past the edge, without needing an id.
  return (
    `<svg x="0" y="0" width="${num(w)}" height="${num(h)}" viewBox="0 0 ${num(w)} ${num(h)}" overflow="hidden">${parts}</svg>` +
    `<path d="M0 0H${num(w)}V${num(h)}H0Z" fill="none" stroke="${INK}" vector-effect="non-scaling-stroke"/>` +
    dimensions(sheet)
  );
}

const describe = (doc: FlagDoc, { xs, ys }: ConstructionSheet) => {
  const short = (n: number) => String(Number(n.toFixed(2)));
  return escapeXml(`Measurements${doc.name ? ` of ${doc.name}` : ''}: ${short(ys.at(-1)!)} units high and ${short(xs.at(-1)!)} units long.`);
};

/** The pale flag with its dimension lines, without captions. It scales to its container. */
export function constructionSvg(doc: FlagDoc, sheet: ConstructionSheet = constructionSheet(doc)): string {
  const { x, y, w, h } = sheet.bounds;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, h].map(num).join(' ')}" role="img" aria-label="${describe(doc, sheet)}">${drawing(doc, sheet)}</svg>`;
}

/** The complete sheet as a standalone SVG file: drawing, notes, colors and caption on white paper. */
export function exportConstructionSvg(doc: FlagDoc): string {
  const sheet = constructionSheet(doc);
  const { bounds, fontSize } = sheet;
  const size = fontSize * 0.8;
  const step = size * 1.7;
  // Wide enough for the caption and the longest line of text.
  const longest = Math.max(CAPTION.length, ...sheet.notes.map((n) => n.length), ...sheet.colors.map((c) => c.term.length + 12));
  const w = Math.max(bounds.w, longest * size * 0.6 + fontSize * 2);
  const x = bounds.x + (bounds.w - w) / 2;
  const left = x + fontSize;
  let y = bounds.y + bounds.h + size;
  const text = (s: string, dx = 0) => `<text x="${num(left + dx)}" y="${num(y)}">${escapeXml(s)}</text>`;
  let legend = '';
  if (doc.name) {
    legend += text(doc.name);
    y += step * 1.2;
  }
  for (const c of sheet.colors) {
    legend += `<rect x="${num(left)}" y="${num(y - size)}" width="${num(size * 1.2)}" height="${num(size * 1.2)}" fill="${c.hex}" stroke="${INK}" stroke-width="0.5"/>`;
    legend += text(`${c.term}  ${c.hex}`, size * 2);
    y += step;
  }
  for (const note of sheet.notes) {
    legend += text(note);
    y += step;
  }
  y += size * 0.4;
  legend += text(CAPTION);
  y += size + fontSize * 0.5;
  const h = y - bounds.y;
  const box = [x, bounds.y, w, h].map(num);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${num(w * 2)}" height="${num(h * 2)}" role="img" aria-label="${describe(doc, sheet)}">` +
    `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${PAPER}"/>` +
    `${drawing(doc, sheet)}<g font-family="${FONT}" font-size="${num(size)}" fill="${INK}" xml:space="preserve">${legend}</g></svg>`
  );
}
