import { flagBox, render, renderShareCard, SHARE_CARD, type FlagDoc, type ShareCardOptions } from '@vexillographer/flag-core';
import instrumentSans from '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url';
import caslonItalic from '@fontsource/libre-caslon-condensed/files/libre-caslon-condensed-latin-400-italic.woff2?url';
import caslon from '@fontsource/libre-caslon-condensed/files/libre-caslon-condensed-latin-500-normal.woff2?url';

/** File name without extension: lower-case words joined by hyphens, or "flag". */
export function fileName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'flag';
}

/** The bare flag as an SVG file: no outline, no watermark. */
export const exportSvg = (doc: FlagDoc): string => render(doc, { title: doc.name.trim() || 'Flag' });

async function drawSvg(svg: string, width: number, height: number): Promise<CanvasRenderingContext2D> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser could not draw the picture.');
    context.drawImage(image, 0, 0, width, height);
    return context;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toPng = ({ canvas }: CanvasRenderingContext2D): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This browser could not make a picture that large.'))), 'image/png'),
  );

/** Draw a standalone SVG onto a canvas of the given size and return it as a PNG. */
export const svgToPng = async (svg: string, width: number, height: number): Promise<Blob> => toPng(await drawSvg(svg, width, height));

/** The bare flag as a PNG. The width follows from the ratio. */
export function exportPng(doc: FlagDoc, { height }: { height: number }): Promise<Blob> {
  const box = flagBox(doc);
  const width = (height * box.w) / box.h;
  return svgToPng(render(doc, { width, title: 'Flag' }), Math.round(width), height);
}

const asDataUrl = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Font not found: ${url}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

/** The card's three fonts, under the names that `renderShareCard` asks for. The page already holds the same files. */
const CARD_FONTS = [
  { family: 'Libre Caslon Condensed', url: caslon, weight: '500', style: 'normal' },
  { family: 'Libre Caslon Condensed', url: caslonItalic, weight: '400', style: 'italic' },
  { family: 'Instrument Sans', url: instrumentSans, weight: '400 700', style: 'normal' },
];

let fontCss: Promise<string> | undefined;
/** The fonts as CSS with the files inside. A picture cannot load the page's fonts. Empty if any is unavailable. */
export function cardFontCss(): Promise<string> {
  fontCss ??= Promise.all(
    CARD_FONTS.map(
      async ({ family, url, weight, style }) =>
        `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(${await asDataUrl(url)}) format('woff2')}`,
    ),
  )
    .then((rules) => rules.join(''))
    .catch(() => {
      fontCss = undefined;
      return '';
    });
  return fontCss;
}

/** Whether any dark pixel was drawn in a region that is otherwise white or the gray of the wall. */
function hasInk(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): boolean {
  const { data } = context.getImageData(x, y, w, h);
  for (let i = 0; i < data.length; i += 4) if (data[i]! < 160 && data[i + 3]! > 128) return true;
  return false;
}

const TRIES = 20;
const pause = () => new Promise((resolve) => setTimeout(resolve, 50));

/**
 * Browsers report an SVG image as ready before they have decoded the fonts inside it, and draw no text
 * at all until then. So draw a sample of every font until each one shows. False if that never happens.
 */
async function fontsAreReady(css: string): Promise<boolean> {
  const letters = CARD_FONTS.map(
    ({ family, weight, style }, i) =>
      `<text x="${i * 40 + 4}" y="30" font-family="${family}" font-weight="${weight.split(' ')[0]}" font-style="${style}">M</text>`,
  ).join('');
  const width = CARD_FONTS.length * 40;
  const sample = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40"><style>${css}</style><g font-size="30">${letters}</g></svg>`;
  for (let i = 0; i < TRIES; i++) {
    const context = await drawSvg(sample, width, 40);
    if (CARD_FONTS.every((_, i) => hasInk(context, i * 40, 0, 40, 40))) return true;
    await pause();
  }
  return false;
}

/** The share card as a 1200 by 630 PNG. */
export async function shareCardPng(options: Omit<ShareCardOptions, 'fontCss'>): Promise<Blob> {
  const { width, height } = SHARE_CARD;
  const css = await cardFontCss();
  if (css && (await fontsAreReady(css))) {
    const svg = renderShareCard({ ...options, fontCss: css });
    for (let i = 0; i < TRIES; i++) {
      const context = await drawSvg(svg, width, height);
      // The site name, in the lower left corner of every card.
      if (hasInk(context, 60, 550, 160, 36)) return toPng(context);
      await pause();
    }
  }
  // Without the font inside, the browser uses a serif and a sans it already has.
  return svgToPng(renderShareCard(options), width, height);
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari starts the download after this turn of the event loop.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
