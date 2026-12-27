import { flagBox } from '../geometry';
import { num } from '../path';
import { SEAM_STROKE, shapes } from '../render';
import type { FlagDoc } from '../schema';

export const SHARE_CARD = { width: 1200, height: 630 } as const;

export interface ShareCardOptions {
  doc: FlagDoc;
  /** The title of the label. "Untitled flag" when empty. */
  name: string;
  /** Small lines beneath the title, e.g. "Vertical triband, 2:3". */
  details?: readonly string[];
  /** The fact line, e.g. "Very close to Romania and Chad." The largest text on the card. */
  verdict: string;
  /** Optional joke, always beneath the fact. */
  dryLine?: string;
  /**
   * CSS placed inside the picture, for `@font-face` rules. An SVG used as an image cannot see the
   * fonts of the page, so the app passes them in as data. Trusted text only. Without it the card is set
   * in a serif and a sans the viewer already has; lines are broken for the wider of the two.
   */
  fontCss?: string;
  /** Lower left corner. */
  siteName?: string;
  /** Lower right corner: what the site is for. */
  pitch?: string;
}

const MARGIN = 60;
/** The flag and its label share the wall between the top margin and this height. */
const HANG = 432;
const FLAG_MAX_W = 648;
const LABEL = { gap: 48, min: 384, max: 560, pad: 31 };
const FOOT = 582;
const WALL = '#CBCBCB';
const INK = '#111111';
const GRAY = '#595959';
const SERIF = "'Libre Caslon Condensed',Georgia,'Times New Roman',serif";
const SANS = "'Instrument Sans','Helvetica Neue',Arial,sans-serif";

const escapeXml = (s: string): string =>
  s
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Rough width of a character in ems, on the wide side so that text in a fallback serif still fits. */
function charWidth(ch: string): number {
  if (/\p{M}/u.test(ch)) return 0;
  if (/[\u1100-\u11FF\u2E80-\uA4CF\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60]/.test(ch)) return 1;
  if (ch > '\uFFFF') return 1.3;
  if (/[iljtfI.,:;'’|!()[\] ]/.test(ch)) return 0.32;
  if (/[mwMW@%—]/.test(ch)) return 0.92;
  if (/\p{Lu}/u.test(ch)) return 0.7;
  if (/\d/.test(ch)) return 0.6;
  return 0.51;
}
const textWidth = (s: string): number => [...s].reduce((sum, ch) => sum + charWidth(ch), 0);

/** Break text into lines no wider than `width` ems. Long words are split; what does not fit ends in "…". */
export function wrapText(text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (let word of text.trim().split(/\s+/u).filter(Boolean)) {
    if (line && textWidth(`${line} ${word}`) <= width) {
      line += ` ${word}`;
      continue;
    }
    if (line) lines.push(line);
    while (textWidth(word) > width) {
      let head = '';
      for (const ch of word) {
        if (head && textWidth(head + ch) > width) break;
        head += ch;
      }
      lines.push(head);
      word = word.slice(head.length);
      if (lines.length > maxLines) break;
    }
    line = word;
    if (lines.length > maxLines) break;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = [...kept[maxLines - 1]!];
  while (last.length && textWidth(`${last.join('')}…`) > width) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.join('').replace(/[\s.,;:]+$/u, '')}…`;
  return kept;
}

interface TextStyle {
  size: number;
  leading: number;
  maxLines: number;
  fill: string;
  sans?: boolean;
  weight?: number;
  italic?: boolean;
  tracking?: number;
}
interface Block extends TextStyle {
  lines: string[];
  /** Space above. */
  gap: number;
}

const DETAIL: TextStyle = { size: 17.4, leading: 27, maxLines: 2, fill: GRAY, sans: true };
/** Sizes for the verdict. It takes the largest that leaves room for everything else. */
const VERDICTS = [60, 54, 48, 42, 37, 32, 28].map((size): TextStyle => ({
  size, leading: Math.round(size * 0.98), maxLines: 5, fill: INK, weight: 500, tracking: -0.022,
}));
const DRY: TextStyle = { size: 28, leading: 33, maxLines: 3, fill: INK, italic: true };

const block = (text: string, width: number, style: TextStyle, gap: number): Block => ({
  ...style, gap, lines: wrapText(text, width / style.size, style.maxLines),
});
const heightOf = (blocks: readonly Block[]) =>
  blocks.reduce((sum, b) => sum + (b.lines.length ? b.gap + b.lines.length * b.leading : 0), 0);

function drawBlocks(blocks: readonly Block[], x: number, top: number): string {
  let y = top;
  let out = '';
  for (const b of blocks) {
    if (!b.lines.length) continue;
    y += b.gap;
    const style = [
      `font-size="${b.size}" fill="${b.fill}"`,
      b.sans && ` font-family="${SANS}"`,
      b.weight && ` font-weight="${b.weight}"`,
      b.italic && ' font-style="italic"',
      b.tracking && ` letter-spacing="${num(b.tracking * b.size)}"`,
    ].filter(Boolean).join('');
    for (const line of b.lines) {
      out += `<text x="${num(x)}" y="${num(y + b.leading * 0.5 + b.size * 0.33)}" ${style}>${escapeXml(line)}</text>`;
      y += b.leading;
    }
  }
  return out;
}

/** The picture for a shared link: the flag on a gray wall beside a label that carries the verdict. A 1200 by 630 SVG. */
export function renderShareCard({
  doc, name, details = [], verdict, dryLine = '', fontCss, siteName = 'Vexillographer', pitch = '',
}: ShareCardOptions): string {
  const { width: W, height: H } = SHARE_CARD;
  const box = flagBox(doc);
  const scale = Math.min(FLAG_MAX_W / box.w, HANG / box.h);
  const fw = Math.round(box.w * scale);
  const fh = Math.round(box.h * scale);

  // The label takes the width that a narrow flag leaves, up to a point. The pair is centered on the wall.
  const labelW = Math.min(LABEL.max, Math.max(LABEL.min, W - 2 * MARGIN - LABEL.gap - fw));
  const fx = Math.round((W - fw - LABEL.gap - labelW) / 2);
  const fy = Math.round(MARGIN + (HANG - fh) / 2);
  const lx = fx + fw + LABEL.gap;

  const inner = labelW - 2 * LABEL.pad;
  const room = HANG - 2 * LABEL.pad;
  const title = name.trim() || 'Untitled flag';
  const top = [
    block(title, inner, { size: 32, leading: 36, maxLines: title.length > 40 ? 3 : 2, fill: INK, weight: 500 }, 0),
    ...details.map((d, i) => block(d, inner, DETAIL, i ? 0 : 3)),
  ];
  const dry = block(dryLine, inner, DRY, 14);
  const left = room - heightOf(top) - heightOf([dry]) - 16;
  const tries = VERDICTS.map((style) => block(verdict, inner, style, 0));
  const fact =
    tries.find((b) => heightOf([b]) <= left && !b.lines.at(-1)?.endsWith('…')) ??
    { ...tries.at(-1)!, lines: wrapText(verdict, inner / VERDICTS.at(-1)!.size, Math.max(1, Math.floor(left / VERDICTS.at(-1)!.leading))) };
  const bottom = [fact, dry];

  const flag = shapes(doc)
    .map((s) => `<path d="${s.d}" fill="${s.fill}"${s.role === 'field' ? ` stroke="${s.fill}" stroke-width="${SEAM_STROKE}"` : ''}/>`)
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    fontCss ? `<style>${fontCss.replace(/</g, '')}</style>` : '',
    `<rect width="${W}" height="${H}" fill="${WALL}"/>`,
    `<svg x="${fx}" y="${fy}" width="${fw}" height="${fh}" viewBox="0 0 ${num(box.w)} ${num(box.h)}" preserveAspectRatio="none" overflow="hidden">${flag}</svg>`,
    `<rect x="${fx + 0.5}" y="${fy + 0.5}" width="${fw - 1}" height="${fh - 1}" fill="none" stroke="#000000" stroke-opacity="0.33"/>`,
    `<g font-family="${SERIF}">`,
    `<rect data-label="" x="${lx}" y="${MARGIN}" width="${labelW}" height="${HANG}" fill="#FFFFFF"/>`,
    drawBlocks(top, lx + LABEL.pad, MARGIN + LABEL.pad),
    // The verdict stands at the foot of the label, whatever its length.
    drawBlocks(bottom, lx + LABEL.pad, MARGIN + HANG - LABEL.pad - heightOf(bottom)),
    `<text x="${MARGIN}" y="${FOOT}" font-size="36" font-weight="500" fill="${INK}">${escapeXml(siteName)}</text>`,
    pitch && `<text x="${W - MARGIN}" y="${FOOT}" font-size="17.4" font-family="${SANS}" text-anchor="end" fill="${INK}">${escapeXml(pitch)}</text>`,
    '</g></svg>',
  ].join('');
}
