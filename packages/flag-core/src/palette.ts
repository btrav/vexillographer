export type SwatchId =
  | 'white' | 'yellow' | 'orange' | 'red' | 'green' | 'dark-green'
  | 'light-blue' | 'blue' | 'navy' | 'black' | 'purple' | 'maroon';

export interface Swatch {
  id: SwatchId;
  /** Everyday name, e.g. "Dark green". */
  name: string;
  hex: string;
  /** Heraldic name, e.g. "Vert". */
  tincture: string;
  /** Heralds call white and yellow "metals" and everything else "colors". */
  metal: boolean;
  /** Light or dark to the eye: the metals and light blue are light. See `tinctureOf` for any other color. */
  light: boolean;
  /** Broad hue family, shared by shades of one color. */
  family: 'white' | 'yellow' | 'orange' | 'red' | 'green' | 'blue' | 'black' | 'purple';
  /** Set when the heraldic name is missing, modern or only approximate. */
  note?: string;
}

export const PALETTE: readonly Swatch[] = [
  { id: 'white', name: 'White', hex: '#FFFFFF', tincture: 'Argent', metal: true, light: true, family: 'white' },
  { id: 'yellow', name: 'Yellow', hex: '#FCD116', tincture: 'Or', metal: true, light: true, family: 'yellow' },
  { id: 'orange', name: 'Orange', hex: '#F77F00', tincture: 'Orange', metal: false, light: false, family: 'orange', note: 'Orange has no classic heraldic name.' },
  { id: 'red', name: 'Red', hex: '#CE1126', tincture: 'Gules', metal: false, light: false, family: 'red' },
  { id: 'green', name: 'Green', hex: '#007A3D', tincture: 'Vert', metal: false, light: false, family: 'green' },
  { id: 'dark-green', name: 'Dark green', hex: '#14532D', tincture: 'Vert', metal: false, light: false, family: 'green' },
  { id: 'light-blue', name: 'Light blue', hex: '#6CACE4', tincture: 'Bleu celeste', metal: false, light: true, family: 'blue', note: 'A modern addition to heraldry.' },
  { id: 'blue', name: 'Blue', hex: '#0039A6', tincture: 'Azure', metal: false, light: false, family: 'blue' },
  { id: 'navy', name: 'Navy', hex: '#0B1F4B', tincture: 'Azure', metal: false, light: false, family: 'blue' },
  { id: 'black', name: 'Black', hex: '#111111', tincture: 'Sable', metal: false, light: false, family: 'black' },
  { id: 'purple', name: 'Purple', hex: '#6B2C91', tincture: 'Purpure', metal: false, light: false, family: 'purple' },
  { id: 'maroon', name: 'Maroon', hex: '#7B1E2B', tincture: 'Murrey', metal: false, light: false, family: 'red', note: 'The nearest heraldic name, and only approximate.' },
];

const byId = new Map(PALETTE.map((s) => [s.id, s]));
export const getSwatch = (id: SwatchId): Swatch => byId.get(id)!;

/** sRGB hex to OKLab [L, a, b]. */
export function hexToOklab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The palette entry closest to any hex color, by OKLab distance. Use it to infer a tincture. */
export function nearestSwatch(hex: string): Swatch {
  const a = hexToOklab(hex);
  const distance = (s: Swatch) => {
    const b = hexToOklab(s.hex);
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  };
  return PALETTE.reduce((best, s) => (distance(s) < distance(best) ? s : best));
}
