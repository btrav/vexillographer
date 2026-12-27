import { hexToOklab, type FlagDoc } from '@vexillographer/flag-core';

/** The amounts of light in a color, from 0 to 1. */
export const linear = (hex: string): number[] =>
  [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
export const toHex = (light: readonly number[]): string =>
  `#${light
    .map((c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;

const PALE = linear('#E9E9E6');

/** How far years of sun take a color toward pale gray. Reds go first and blues last. */
function loss(hex: string): number {
  const [light, a, b] = hexToOklab(hex);
  const strength = Math.hypot(a, b);
  if (strength < 0.03) return 0.12 * (1 - light);
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  if (hue < 75 || hue >= 300) return 0.38;
  if (hue < 118) return 0.4;
  return hue < 200 ? 0.3 : 0.2;
}

export const recolor = (doc: FlagDoc, change: (hex: string) => string): FlagDoc => ({ ...doc, palette: doc.palette.map(change) });

export const faded = (doc: FlagDoc): FlagDoc =>
  recolor(doc, (hex) => {
    const share = loss(hex);
    return toHex(linear(hex).map((c, i) => c + (PALE[i]! - c) * share));
  });

/** Each color as the gray that is as bright. */
export const colorless = (doc: FlagDoc): FlagDoc =>
  recolor(doc, (hex) => {
    const [r, g, b] = linear(hex) as [number, number, number];
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return toHex([light, light, light]);
  });
