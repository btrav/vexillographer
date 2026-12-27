import { flagBox, render, renderShareCard, SHARE_CARD, type FlagDoc, type ShareCardOptions } from '@vexillographer/flag-core';
import newsreaderItalic from '@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2?url';
import newsreader from '@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2?url';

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

let fontCss: Promise<string> | undefined;
/** The placard font as CSS with the font inside. A picture cannot load the page's fonts. Empty if unavailable. */
export function cardFontCss(): Promise<string> {
  fontCss ??= Promise.all([asDataUrl(newsreader), asDataUrl(newsreaderItalic)])
    .then(([normal, italic]) =>
      [[normal, 'normal'], [italic, 'italic']]
        .map(([src, style]) => `@font-face{font-family:'Newsreader';font-weight:200 800;font-style:${style};src:url(${src}) format('woff2')}`)
        .join(''),
    )
    .catch(() => {
      fontCss = undefined;
      return '';
    });
  return fontCss;
}

/** Whether any dark pixel was drawn in a region that is otherwise near-white. */
function hasInk(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): boolean {
  const { data } = context.getImageData(x, y, w, h);
  for (let i = 0; i < data.length; i += 4) if (data[i]! < 160 && data[i + 3]! > 128) return true;
  return false;
}

const TRIES = 20;
const pause = () => new Promise((resolve) => setTimeout(resolve, 50));

/**
 * Browsers report an SVG image as ready before they have decoded the fonts inside it, and draw no text
 * at all until then. So draw a sample of both styles until each one shows. False if that never happens.
 */
async function fontIsReady(css: string): Promise<boolean> {
  const sample = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><style>${css}</style><g font-family="Newsreader" font-size="30"><text x="4" y="30">M</text><text x="44" y="30" font-style="italic">M</text></g></svg>`;
  for (let i = 0; i < TRIES; i++) {
    const context = await drawSvg(sample, 80, 40);
    if (hasInk(context, 0, 0, 40, 40) && hasInk(context, 40, 0, 40, 40)) return true;
    await pause();
  }
  return false;
}

/** The share card as a 1200 by 630 PNG. */
export async function shareCardPng(options: Omit<ShareCardOptions, 'fontCss'>): Promise<Blob> {
  const { width, height } = SHARE_CARD;
  const css = await cardFontCss();
  if (css && (await fontIsReady(css))) {
    const svg = renderShareCard({ ...options, fontCss: css });
    for (let i = 0; i < TRIES; i++) {
      const context = await drawSvg(svg, width, height);
      // The site name, in the upper left corner of every card.
      if (hasInk(context, 30, 30, 120, 30)) return toPng(context);
      await pause();
    }
  }
  // Without the font inside, the browser uses a serif it already has.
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
