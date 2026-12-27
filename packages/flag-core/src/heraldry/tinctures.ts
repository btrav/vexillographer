import { getSwatch, hexToOklab, nearestSwatch, type SwatchId } from '../palette';
import type { GlossaryKey } from './glossary';

export interface Tincture {
  /** The nearest palette color. */
  swatchId: SwatchId;
  /** Everyday color name, lower case: "red", "light blue", "gray". */
  colorName: string;
  /** Heraldic name: "Gules". */
  tincture: string;
  term: GlossaryKey;
  /** Whether it counts as light next to a dark color: white, yellow, light blue and anything pale. See `lightOf`. */
  light: boolean;
  /** Whether heralds call it a "metal": a light white or yellow. Light blue is light, but to them a "color". */
  metal: boolean;
  /** True when the heraldic name is missing or only roughly right. */
  approximate: boolean;
  /** One sentence, set when the name needs a caveat. */
  note?: string;
}

const TERMS: Record<SwatchId, GlossaryKey> = {
  white: 'argent', yellow: 'or', orange: 'orange', red: 'gules', green: 'vert', 'dark-green': 'vert',
  'light-blue': 'bleu-celeste', blue: 'azure', navy: 'azure', black: 'sable', purple: 'purpure', maroon: 'murrey',
};

type Name = Omit<Tincture, 'light' | 'metal'>;

const from = (id: SwatchId, colorName?: string, note?: string): Name => {
  const s = getSwatch(id);
  const caveat = note ?? (id === 'maroon' ? 'Murrey, a mulberry red, is the nearest heraldic name for maroon and only approximate.' : s.note);
  return {
    swatchId: id,
    colorName: colorName ?? s.name.toLowerCase(),
    tincture: s.tincture,
    term: TERMS[id],
    // Bleu celeste is modern but exact.
    approximate: note !== undefined || id === 'orange' || id === 'maroon',
    ...(caveat ? { note: caveat } : {}),
  };
};

/** OKLab lightness from which any color at all is light next to a dark one: pale pink, pale blue, mint. */
const PALE = 0.85;
/**
 * Gold, silver and light blue darker than this no longer read as light: old gold, khaki, mid gray, steel blue. For blues
 * it is about where the contrast with white passes 3 to 1.
 */
const DULL = 0.65;

/**
 * Light or dark, for the rule of tincture. The nearest swatch decides, but for two cases that its name would get wrong:
 * a color so pale that it is light whatever its hue, and a gold, gray or light blue too dull to be light. Heralds count
 * light blue (bleu celeste) as a color. We go by the eye: it belongs beside dark colors, not beside white or yellow.
 * Orange stays dark.
 */
const lightOf = (id: SwatchId, lightness: number): boolean => lightness >= (getSwatch(id).light ? DULL : PALE);

/** The nearest heraldic tincture for any "#RRGGBB" color. Everyday names outside heraldry (gray, pink, brown) are kept. */
export function tinctureOf(hex: string): Tincture {
  const nearest = nameOf(hex);
  const light = lightOf(nearest.swatchId, hexToOklab(hex)[0]);
  return { ...nearest, light, metal: light && getSwatch(nearest.swatchId).metal };
}

function nameOf(hex: string): Name {
  const [l, a, b] = hexToOklab(hex);
  const chroma = Math.hypot(a, b);
  const hue = (Math.atan2(b, a) * 180) / Math.PI;

  // Grays have no hue, so plain distance would send them to whichever color happens to be as bright.
  if (chroma < 0.035) {
    if (l >= 0.9) return from('white');
    if (l < 0.3) return from('black');
    return l >= 0.65
      ? from('white', 'light gray', 'Gray has no classic heraldic name. A light gray is nearest to silver.')
      : from('black', l < 0.45 ? 'dark gray' : 'gray', 'Gray has no classic heraldic name. Black is the nearest.');
  }
  if (hue > -45 && hue < 15 && l >= 0.62) {
    return from('red', 'pink', 'Pink has no classic heraldic name. Red is the nearest.');
  }
  if (hue > 35 && hue < 85 && l < 0.62) {
    return {
      ...from('orange', 'brown', 'Brown is outside the classic tinctures. The old word tenné, a tawny shade, is the nearest.'),
      tincture: 'Tenné',
      term: 'tenne',
    };
  }
  if (hue >= 60 && hue < 110 && l > 0.7 && chroma < 0.12) return from('yellow', 'tan', 'Tan has no heraldic name. Gold is the nearest.');
  if (hue > -170 && hue < -60 && l > 0.62) return from('light-blue');
  if (hue > 120 || hue < -170) return from(l < 0.42 ? 'dark-green' : 'green');
  return from(nearestSwatch(hex).id);
}

/** WCAG relative luminance, 0 to 1. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 (same brightness) to 21 (black and white). */
export function luminanceRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Close enough that the eye takes the two for one color. */
export function looksSame(a: string, b: string): boolean {
  const [p, q] = [hexToOklab(a), hexToOklab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.035;
}
