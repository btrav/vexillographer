import { hexToOklab } from '../palette';
import type { Charge, FlagDoc, Overlay } from '../schema';

/**
 * Designs that must not get a share card. Private: `checkDesign` says only yes or no, and this list is
 * not exported from the package. Each entry gives reference flags built from the ordinary layers, how
 * much of each painted area must coincide, and which colorings count. Entries stay narrow on purpose:
 * blocking an ordinary flag is worse than missing a bad one.
 */
export interface BlockedDesign {
  /** For tests and maintainers only. */
  id: string;
  /** The ratio is replaced by that of the flag being checked. */
  refs: FlagDoc[];
  /** Palette index in the refs -> least overlap (intersection over union) with one color of the flag. */
  areas: Readonly<Record<number, number>>;
  /** Palette index of a charge too small to compare by area. Its color is read from the structure. */
  small?: { color: number; token: string };
  /** Judges the flag's own colors, listed by the refs' palette index. */
  colors: (c: Readonly<Record<number, Tone>>) => boolean;
}

export interface Tone {
  light: boolean;
  dark: boolean;
  /** Dark and without hue. */
  black: boolean;
  gray: boolean;
  red: boolean;
}

export function tone(hex: string): Tone {
  const [L, a, b] = hexToOklab(hex);
  const chroma = Math.hypot(a, b);
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  return {
    light: L > 0.8,
    dark: L < 0.4,
    black: L < 0.35 && chroma < 0.05,
    gray: chroma < 0.04,
    red: chroma > 0.08 && hue > -5 && hue < 45 && L < 0.72,
  };
}

const doc = (colors: number, field: FlagDoc['field'], overlays: Overlay[], charges: Charge[]): FlagDoc => ({
  v: 1,
  name: '',
  ratio: { h: 3, w: 5 },
  // Any distinct colors do: entries are compared by area, not by shade.
  palette: ['#CC0000', '#FFFFFF', '#000000', '#0000CC'].slice(0, colors),
  field,
  overlays,
  charges,
});
const plain: FlagDoc['field'] = { type: 'plain', colors: [0] };
const single = { type: 'single' } as const;
const at = (id: string, charge: string, x: number, size: number, color: number, rotation = 0): Charge => ({
  id, charge, x, y: 0.5, size, rotation, arrangement: single, colors: [color],
});

const DISC_SIZES = [0.5, 0.65, 0.85];
const DISC_X = [0.5, 0.38];
/** A quarter turn brings the cross back onto itself. */
const TURNS = [0, 22.5, 45, 67.5];

const crossOnDisc = DISC_SIZES.flatMap((disc) =>
  DISC_X.flatMap((x) =>
    TURNS.flatMap((turn) =>
      [0.6, 0.9].map((part) => doc(3, plain, [], [at('disc', 'disc', x, disc, 1), at('cross', 'cross', x, disc * part, 2, turn)])),
    ),
  ),
);

const crossedEnsign = [0.38, 0.5].flatMap((x) =>
  [0.35, 0.5].flatMap((disc) =>
    [0.12, 0.22].map((width) =>
      doc(
        3,
        plain,
        [{ id: 'arms', type: 'nordic-cross', x, width, color: 2, fimbriation: { color: 1, width: 0.04 } }],
        [at('disc', 'disc', x, disc, 1), at('cross', 'cross', x, disc * 0.7, 2, 45)],
      ),
    ),
  ),
);

/** A ring and a cross of one color, in either paint order, on the field or on a disc. */
const wheel = (onDisc: boolean) =>
  [0.5, 0.65, 0.8].flatMap((ring) =>
    [0.75, 1, 1.3].flatMap((part) =>
      DISC_X.flatMap((x) => {
        const color = onDisc ? 2 : 1;
        const parts = [at('ring', 'ring', x, ring, color), at('cross', 'cross', x, ring * part, color)];
        const disc = onDisc ? [at('disc', 'disc', x, Math.min(1, Math.max(ring, ring * part) * 1.15), 1)] : [];
        const colors = onDisc ? 3 : 2;
        return [doc(colors, plain, [], [...disc, ...parts]), doc(colors, plain, [], [...disc, ...parts.reverse()])];
      }),
    ),
  );

/** An eagle on a disc, upright. The size of an eagle is a share of the disc's. */
const eagleOnDisc = DISC_SIZES.flatMap((disc) =>
  DISC_X.flatMap((x) => [0.65, 0.9].map((part) => doc(3, plain, [], [at('disc', 'disc', x, disc, 1), at('eagle', 'eagle', x, disc * part, 2)]))),
);

/** An eagle that holds a roundel or a wreath with a cross in it. */
const eagleWithCross = DISC_X.flatMap((x) =>
  [0.45, 0.6].flatMap((eagle) =>
    ['disc', 'ring'].flatMap((round) =>
      [0, 45].map((turn) => {
        const low = 0.4 + eagle * 0.4 + 0.12;
        const [frame, mark] = [at('frame', round, x, 0.3, round === 'ring' ? 2 : 1), at('cross', 'cross', x, 0.18, 2, turn)];
        return doc(3, plain, [], [{ ...at('eagle', 'eagle', x, eagle, 2), y: 0.4 }, { ...frame, y: low }, { ...mark, y: low }]);
      }),
    ),
  ),
);

/** A cross in the middle of a cogwheel, on a disc. */
const cogAndCross = [0.7, 0.85].flatMap((disc) =>
  DISC_X.flatMap((x) =>
    [0, 45].flatMap((turn) =>
      [0.4, 0.6].map((part) =>
        doc(3, plain, [], [at('disc', 'disc', x, disc, 1), at('cog', 'cog', x, disc * 0.85, 2), at('cross', 'cross', x, disc * part, 1, turn)]),
      ),
    ),
  ),
);

/** Two rows of seven stars along the arms of a saltire, in a box given in fractions of a 3:5 flag. */
const starredArms = (w: number, h: number): Charge[] => {
  const [bw, bh] = [w * 5, h * 3];
  const angle = (Math.atan2(bh, bw) * 180) / Math.PI;
  const spacing = Math.hypot(bw, bh) / 3 / 8;
  return [angle, -angle].map((a, i) => ({
    id: `stars-${i}`, charge: 'star-5', x: w / 2, y: h / 2, size: 0.1 * h, rotation: 0, colors: [1],
    arrangement: { type: 'row', count: 7, spacing, angle: a },
  }));
};
const edge = { color: 1, width: 0.03 };
const starsAndColors = (c: Readonly<Record<number, Tone>>, ground: number, arms: number) =>
  c[1]!.light && !c[arms]!.light && !c[arms]!.red && (c[ground]!.red || (c[ground]!.gray && c[arms]!.gray));

export const BLOCKLIST: readonly BlockedDesign[] = [
  {
    // The nearest thing to the Nazi party flag that the charge library can express.
    id: 'cross-on-disc',
    refs: crossOnDisc,
    areas: { 0: 0.6, 1: 0.45, 2: 0.4 },
    colors: (c) =>
      (c[1]!.light && !c[0]!.light && (c[2]!.black || (c[0]!.red && c[2]!.dark))) ||
      (c[0]!.red && c[1]!.black && c[2]!.light),
  },
  {
    // The same with a cross in the color of the field, which only counts in black.
    id: 'cross-through-disc',
    refs: crossOnDisc.map((d) => ({ ...d, charges: d.charges.map((c) => (c.charge === 'cross' ? { ...c, colors: [0] } : c)) })),
    areas: { 0: 0.6, 1: 0.55 },
    colors: (c) => c[0]!.black && c[1]!.light,
  },
  {
    // The same emblem on the arms of a cross: the war ensign of 1935.
    id: 'crossed-ensign',
    refs: crossedEnsign,
    areas: { 0: 0.6, 2: 0.4 },
    small: { color: 1, token: 'disc@cross' },
    colors: (c) => c[0]!.red && c[2]!.dark && c[1]!.light,
  },
  {
    // The white-power version of the sun cross. Only in its usual colors: most sun crosses are harmless.
    id: 'wheel-on-field',
    refs: wheel(false),
    areas: { 0: 0.6, 1: 0.6 },
    colors: (c) => c[1]!.light && (c[0]!.red || c[0]!.black),
  },
  {
    id: 'wheel-on-disc',
    refs: wheel(true),
    areas: { 0: 0.5, 1: 0.35, 2: 0.6 },
    colors: (c) => c[0]!.red && c[1]!.light && c[2]!.black,
  },
  {
    // The Confederate battle flag, also in black and gray.
    id: 'starred-saltire',
    refs: [0.15, 0.22, 0.3].map((width) =>
      ({ ...doc(4, plain, [{ id: 'arms', type: 'saltire', width, color: 3, fimbriation: edge }], starredArms(1, 1)) })),
    areas: { 0: 0.55, 3: 0.45 },
    small: { color: 1, token: 'star@saltire' },
    colors: (c) => starsAndColors(c, 0, 3),
  },
  {
    // The same as a canton: the second Confederate national flag and flags derived from it.
    id: 'starred-saltire-canton',
    refs: [[0.4, 2 / 3], [0.4, 0.5], [0.33, 0.55], [0.5, 0.5]].map(([w, h]) => {
      const d = doc(
        4,
        { type: 'plain', colors: [2] },
        [
          { id: 'canton', type: 'canton', w: w!, h: h!, color: 0 },
          { id: 'arms', type: 'saltire', region: 'canton', width: 0.22, color: 3, fimbriation: edge },
        ],
        starredArms(w!, h!),
      );
      return d;
    }),
    areas: { 0: 0.35, 3: 0.35 },
    small: { color: 1, token: 'star@canton/saltire' },
    colors: (c) => starsAndColors(c, 0, 3),
  },
  {
    // The imperial German war flag, now a neo-Nazi stand-in. The plain black, white and red triband of
    // the Empire is left alone: it is a historical national flag.
    id: 'cross-and-tricolor-canton',
    refs: [0.4, 0.5].flatMap((x) =>
      [0.08, 0.16].map((width) =>
        doc(
          3,
          { type: 'plain', colors: [1] },
          [
            { id: 'arms', type: 'nordic-cross', x, width, color: 2 },
            { id: 'canton', type: 'canton', w: x - 0.05, h: 0.42, color: 2 },
            { id: 'band', type: 'fess', region: 'canton', y: 0.5, width: 1 / 3, color: 1 },
            { id: 'band-2', type: 'fess', region: 'canton', y: 5 / 6, width: 1 / 3, color: 0 },
          ],
          [],
        ),
      ),
    ),
    areas: { 0: 0.35, 1: 0.6, 2: 0.4 },
    colors: (c) => c[0]!.red && c[1]!.light && c[2]!.black,
  },
  {
    // The national eagle as a party badge: black on white on red. An eagle on a disc in other colors is fine.
    id: 'eagle-on-disc',
    refs: eagleOnDisc,
    areas: { 0: 0.6, 1: 0.35, 2: 0.4 },
    colors: (c) => c[0]!.red && c[1]!.light && c[2]!.black,
  },
  {
    // The same eagle with the emblem in its claws. The library's plain cross is the nearest thing to it.
    id: 'eagle-with-cross',
    refs: eagleWithCross,
    areas: { 0: 0.6, 2: 0.45 },
    colors: (c) => c[2]!.black && (c[0]!.red || c[0]!.light),
  },
  {
    // The labor organization of the same party.
    id: 'cog-and-cross',
    refs: cogAndCross,
    areas: { 0: 0.6, 1: 0.3, 2: 0.4 },
    colors: (c) => c[0]!.red && c[1]!.light && c[2]!.black,
  },
];
