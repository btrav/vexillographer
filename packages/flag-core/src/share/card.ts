import { flagBox } from '../geometry';
import { num } from '../path';
import { SEAM_STROKE, shapes } from '../render';
import type { FlagDoc } from '../schema';

export const SHARE_CARD = { width: 1200, height: 630 } as const;

export interface ShareCardOptions {
  doc: FlagDoc;
  /** Shown as the title of the placard. "Untitled flag" when empty. */
  name: string;
  /** The fact line, e.g. "Very close to Romania and Chad." */
  verdict: string;
  /** The flag in plain words. */
  description: string;
  /** Optional joke, always beneath the fact. */
  dryLine?: string;
  /**
   * CSS placed inside the picture, for `@font-face` rules. An SVG used as an image cannot see the
   * fonts of the page, so the app passes the font in as data. Trusted text only.
   */
  fontCss?: string;
  /** The small line in the upper left corner. */
  siteName?: string;
}

const MARGIN = 36;
const FLAG_MAX = { w: 810, h: 558 };
const PLACARD = { min: 282, max: 400, padX: 22, padY: 22 };
const INK = '#1A1A1A';
const GRAY = '#5E5E5E';
const FONT = "'Newsreader Variable','Newsreader',Georgia,'Times New Roman',serif";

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
  weight?: number;
  italic?: boolean;
  /** Space above, unless first. */
  gap: number;
}

/** The picture for a shared link: the flat flag on a wall with a small museum placard. A 1200 by 630 SVG. */
export function renderShareCard({ doc, name, verdict, description, dryLine, fontCss, siteName = 'Vexillographer' }: ShareCardOptions): string {
  const { width: W, height: H } = SHARE_CARD;
  const box = flagBox(doc);
  const scale = Math.min(FLAG_MAX.w / box.w, FLAG_MAX.h / box.h);
  const fw = Math.round(box.w * scale);
  const fh = Math.round(box.h * scale);

  // The placard stands beside the flag, and widens when a narrow flag leaves room.
  const placardW = Math.min(PLACARD.max, Math.max(PLACARD.min, W - 3 * MARGIN - fw));
  const left = MARGIN + placardW + MARGIN;
  const fx = Math.round(left + (W - MARGIN - left - fw) / 2);
  const fy = Math.round((H - fh) / 2);

  const blocks: Array<[string, TextStyle]> = [
    [name.trim() || 'Untitled flag', { size: 32, leading: 36, maxLines: 3, fill: INK, weight: 500, gap: 0 }],
    [verdict, { size: 23, leading: 28, maxLines: 4, fill: INK, gap: 14 }],
    [dryLine ?? '', { size: 19, leading: 24, maxLines: 3, fill: INK, italic: true, gap: 8 }],
    [description, { size: 18, leading: 24, maxLines: 6, fill: GRAY, gap: 14 }],
  ];
  const inner = placardW - 2 * PLACARD.padX;
  let y = 0;
  const text: string[] = [];
  for (const [content, s] of blocks) {
    const lines = wrapText(content, inner / s.size, s.maxLines);
    if (!lines.length) continue;
    if (y) y += s.gap;
    for (const line of lines) {
      const baseline = y + s.leading * 0.5 + s.size * 0.33;
      text.push(
        `<text x="${PLACARD.padX}" y="${num(PLACARD.padY + baseline)}" font-size="${s.size}" fill="${s.fill}"${s.weight ? ` font-weight="${s.weight}"` : ''}${s.italic ? ' font-style="italic"' : ''}>${escapeXml(line)}</text>`,
      );
      y += s.leading;
    }
  }
  const placardH = y + 2 * PLACARD.padY;
  const py = H - MARGIN - placardH;

  const flag = shapes(doc)
    .map((s) => `<path d="${s.d}" fill="${s.fill}"${s.role === 'field' ? ` stroke="${s.fill}" stroke-width="${SEAM_STROKE}"` : ''}/>`)
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    fontCss ? `<style>${fontCss.replace(/</g, '')}</style>` : '',
    `<rect width="${W}" height="${H}" fill="#F7F6F2"/>`,
    `<svg x="${fx}" y="${fy}" width="${fw}" height="${fh}" viewBox="0 0 ${num(box.w)} ${num(box.h)}" preserveAspectRatio="none" overflow="hidden">${flag}</svg>`,
    `<rect x="${fx - 0.5}" y="${fy - 0.5}" width="${fw + 1}" height="${fh + 1}" fill="none" stroke="#767676"/>`,
    `<g font-family="${FONT}">`,
    `<text x="${MARGIN}" y="${MARGIN + 14}" font-size="17" fill="${GRAY}">${escapeXml(siteName)}</text>`,
    `<g transform="translate(${MARGIN} ${num(py)})">`,
    `<rect x="0.5" y="0.5" width="${placardW - 1}" height="${num(placardH - 1)}" fill="#FFFFFF" stroke="#CFCFCF"/>`,
    ...text,
    '</g></g></svg>',
  ].join('');
}
