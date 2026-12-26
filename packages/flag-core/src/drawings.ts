/**
 * Outlines of the charges that are drawn by hand. All were drawn for this project.
 *
 * The house style: flat silhouettes with straight cuts and full curves, no line thinner than about 4 and no
 * gap narrower than about 3, so that they hold together 24 pixels high. Coordinates run from -50 to 50, y down, and are
 * scaled to the unit grid here. Outlines run clockwise and holes counterclockwise.
 */
import { arc } from './path';

type Command = [letter: string, ...numbers: number[]];

const parse = (d: string): Command[] =>
  [...d.matchAll(/([MLC])([^MLCZ]*)/g)].map(([, letter, args]) => [letter!, ...(args!.match(/-?[\d.]+/g) ?? []).map(Number)]);
const write = (n: number) => String(Math.round(n * 1000) / 1e5 + 0);
/** From the drawing grid to the unit grid. */
const unit = (d: string): string => d.replace(/-?\d[\d.]*(e-?\d+)?/g, (n) => write(Number(n)));

/**
 * A symmetrical outline from its right half, which runs from top to bottom. When the half does not start on
 * the center line, `top` leads from its mirrored start back to it.
 */
function mirrored(half: string, top = ''): string {
  const points: Array<[x: number, y: number]> = [];
  const letters: string[] = [];
  for (const [letter, ...n] of parse(half)) {
    letters.push(letter);
    for (let i = 0; i < n.length; i += 2) points.push([-n[i]!, n[i + 1]!]);
  }
  points.reverse();
  let back = `L${points[0]!.join(' ')}`;
  let at = 1;
  for (const letter of letters.slice(1).reverse()) {
    const count = letter === 'C' ? 3 : 1;
    back += `${letter}${points.slice(at, at + count).map((p) => p.join(' ')).join(' ')}`;
    at += count;
  }
  return `${half}${back}${top}Z`;
}

const on = (cx: number, cy: number, r: number, deg: number): [number, number] => [
  cx + r * Math.sin((deg * Math.PI) / 180),
  cy - r * Math.cos((deg * Math.PI) / 180),
];
const disc = (cx: number, cy: number, r: number) => `M${on(cx, cy, r, 0).join(' ')}${arc(cx, cy, r, 0, 360)}Z`;
const hole = (cx: number, cy: number, r: number) => `M${on(cx, cy, r, 0).join(' ')}${arc(cx, cy, r, 360, 0)}Z`;
const polygon = (points: ReadonlyArray<readonly [number, number]>) => `M${points.map((p) => p.join(' ')).join('L')}Z`;

export const heart = unit(mirrored('M0 -27C6 -41 17 -46 27 -46C40 -46 50 -36 50 -21C50 6 24 26 0 47'));

export const fleurDeLis = unit(
  mirrored(
    'M0 -50C5 -40 15 -33 15 -20C15 -10 9 -4 7 8L11 8C12 -8 20 -22 32 -22C43 -22 50 -14 50 -4C50 7 42 15 33 14' +
      'C38 9 39 2 34 -1C27 -4 21 0 20 8L24 8L24 18L15 18C16 26 22 31 30 31C24 38 13 37 9 30C9 38 5 45 0 50',
  ),
);

export const trefoil = (() => {
  const r = 21.5;
  const [top, side] = [{ x: 0, y: -28.5 }, { x: 22, y: 5 }];
  // Where the upper leaf meets the one beside it, on the outside.
  const [dx, dy] = [side.x - top.x, side.y - top.y];
  const apart = Math.hypot(dx, dy);
  const rise = Math.sqrt(r * r - (apart / 2) ** 2);
  const meet = [top.x + dx / 2 - (dy / apart) * -rise, top.y + dy / 2 - (dx / apart) * rise] as const;
  const angle = (c: { x: number; y: number }, [x, y]: readonly [number, number]) => (Math.atan2(x - c.x, c.y - y) * 180) / Math.PI;
  const stem = [4, side.y + Math.sqrt(r * r - (4 - side.x) ** 2)] as const;
  return unit(
    mirrored(
      `M0 -50${arc(top.x, top.y, r, 0, angle(top, meet))}${arc(side.x, side.y, r, angle(side, meet), 360 + angle(side, stem))}C4 34 7 43 13 50`,
    ),
  );
})();

export const mapleLeaf = unit(
  mirrored('M0 -50L8 -34L18 -39L13 -13L25 -26L29 -18L44 -21L39 -7L49 -2L26 16L29 25L3 20L4.5 50'),
);

export const conifer = unit(mirrored('M0 -50L18 -22L10 -22L27 5L14 5L36 34L5.5 34L5.5 50'));

export const tree = unit(
  mirrored('M0 -50C12 -50 21 -44 23 -35C36 -36 45 -26 43 -14C52 -4 46 13 32 13C26 21 13 21 7 14L7 32C7 41 11 46 18 50'),
);

/** A pointed oval that grows from x, y at an angle clockwise from straight up. */
const grain = (x: number, y: number, length: number, width: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  const at = (across: number, along: number) => [x + across * Math.cos(a) + along * Math.sin(a), y + across * Math.sin(a) - along * Math.cos(a)].join(' ');
  return `M${at(0, 0)}C${at(-width * 0.75, length * 0.3)} ${at(-width * 0.6, length * 0.75)} ${at(0, length)}C${at(width * 0.6, length * 0.75)} ${at(width * 0.75, length * 0.3)} ${at(0, 0)}Z`;
};
export const wheatEar = unit(
  [-16, -1, 14, 29].flatMap((y) => [grain(-1, y, 25, 9, -42), grain(1, y, 25, 9, 42)]).join('') +
    grain(0, -26, 24, 11, 0) +
    polygon([[-2.2, -28], [2.2, -28], [2.2, 50], [-2.2, 50]]),
);

// The cap is set apart by a gap, so that it also shows when the whole charge has one color.
export const mountain = unit('M-50 38L-26 -6L-17 -14L-9 -3L-2 -13L6 -8L13 3L22 -11L50 38Z');
export const snow = unit('M-10 -38L4 -14L-2.5 -19L-9.5 -9L-17 -20L-23 -14.5Z');

/** One wavy bar as wide as the grid: humps and dips by turns, there along the top and back along the bottom. */
const wavyBar = (y: number, thick: number): string => {
  const [humps, high, k] = [4, 9, 9];
  const step = 100 / humps;
  const run = (from: number, sign: number, level: number) =>
    Array.from({ length: humps }, (_, i) => {
      const x = from + sign * i * step;
      const peak = level + ((sign > 0 ? i : humps - 1 - i) % 2 ? high : -high);
      return `C${x + sign * k} ${peak} ${x + sign * (step - k)} ${peak} ${x + sign * step} ${level}`;
    }).join('');
  return `M-50 ${y}${run(-50, 1, y)}L50 ${y + thick}${run(50, -1, y + thick)}Z`;
};
export const waves = unit([-32, -6, 20].map((y) => wavyBar(y, 12)).join(''));

export const eagle = unit(
  mirrored(
    'M6 -27C7 -19 12 -16 17 -20C23 -26 26 -37 33 -47L36 -31L49 -33L39 -16L50 -11L36 -2L43 10L29 7L29 19L15 9L12 20' +
      'L18 29L28 27L23 33L26 41L17 37L12 43L11 33L6 28L13 50L6 45L0 50',
    'C-7 -32 -8 -35 -11 -35L-20 -32C-20 -39 -16 -43 -11 -44C-7 -50 5 -50 8 -42C10 -37 7 -33 6 -27',
  ),
);

export const bird = unit(
  'M-50 -3L-40 -9C-37 -17 -26 -19 -20 -12C-19 -28 -8 -42 14 -48C22 -32 22 -18 14 -5C26 -5 36 -9 46 -18L44 -5L50 3L38 7C26 23 8 30 -8 26C-26 22 -34 12 -38 2Z',
);

export const fish = unit(
  `M-50 1C-42 -10 -30 -18 -16 -21L-2 -34L12 -19C20 -15 26 -10 31 -5L50 -23C44 -8 44 9 50 24L31 7C24 14 16 19 8 21L-4 32L-14 23C-29 20 -42 12 -50 1Z${hole(-31, -4, 4)}`,
);

export const scallop = (() => {
  const lobes = 7;
  const at = (i: number, r: number) => on(0, 2, r, 72 + (216 * i) / lobes);
  const edge = Array.from({ length: lobes }, (_, i) => `C${[at(i + 0.12, 50), at(i + 0.88, 50), at(i + 1, 43)].flat().join(' ')}`).join('');
  // Narrow wedges, cut out, that run from the hinge toward the dips in the edge.
  const grooves = Array.from({ length: lobes - 1 }, (_, i) => {
    const [x, y] = at(i + 1, 39);
    const [fx, fy] = [x * 0.2, -31 + (y + 31) * 0.2];
    const length = Math.hypot(x - fx, y - fy);
    const [nx, ny] = [(-(y - fy) / length) * 1.9, ((x - fx) / length) * 1.9];
    return polygon([[fx, fy], [x + nx, y + ny], [x - nx, y - ny]]);
  }).join('');
  return unit(`M-16 -48L16 -48L16 -38C30 -34 40 -24 ${at(0, 43).join(' ')}${edge}C-40 -24 -30 -34 -16 -38Z${grooves}`);
})();

export const anchor = unit(
  mirrored(`M0 -50${arc(0, -39, 11, 0, 153)}L5 -24L24 -24L24 -15L5 -15L5 33C18 31 28 23 31 11L22 13L41 -9L50 19L41 16C37 36 20 46 0 50`) + hole(0, -39, 5),
);

export const key = unit(
  `M-9 -16.6${arc(-4, -32, 18, 196, 524)}L1 22L20 22L20 31L10 31L10 39L20 39L20 50L-9 50Z${hole(-4, -32, 9)}`,
);

export const sword = unit(
  mirrored('M0 -50L7 -38L7 16L25 16L25 24L5 24L5 35C10 36 10 50 0 50'),
);

export const crown = unit(
  mirrored('M0 -30L14 0L42 -24L34 20') + polygon([[-34, 25], [34, 25], [34, 37], [-34, 37]]) + disc(0, -33, 6) + disc(43, -27, 6) + disc(-43, -27, 6),
);

export const tower = unit(
  mirrored(`M0 -50L8 -50L8 -39L18 -39L18 -50L34 -50L34 -28L26 -21L26 38L34 38L34 50L10 50L10 30${arc(0, 30, 10, 90, 0)}`) + polygon([[-3.5, -14], [-3.5, 4], [3.5, 4], [3.5, -14]]),
);

export const cog = (() => {
  const teeth = 8;
  const points = Array.from({ length: teeth }, (_, i) => {
    const a = (i * 360) / teeth;
    return [on(0, 0, 38, a - 13), on(0, 0, 50, a - 8.5), on(0, 0, 50, a + 8.5), on(0, 0, 38, a + 13)];
  }).flat();
  return unit(polygon(points) + hole(0, 0, 16));
})();

export const wheel = (() => {
  const spokes = 8;
  const [hub, rim, half] = [11, 40, 2.6];
  const lean = (r: number) => (Math.asin(half / r) * 180) / Math.PI;
  const gaps = Array.from({ length: spokes }, (_, i) => {
    const [a, b] = [(i * 360) / spokes, ((i + 1) * 360) / spokes];
    const [inA, inB, outA, outB] = [a + lean(hub), b - lean(hub), a + lean(rim), b - lean(rim)];
    return `M${on(0, 0, hub, inA).join(' ')}${arc(0, 0, hub, inA, inB)}L${on(0, 0, rim, outB).join(' ')}${arc(0, 0, rim, outB, outA)}Z`;
  }).join('');
  return unit(disc(0, 0, 50) + gaps);
})();

export const ship = unit(
  'M-48 20L48 20C44 34 38 42 32 45L-30 45C-38 42 -44 34 -48 20Z' + 'M-2.2 -50L2.2 -50L2.2 21L-2.2 21Z' + 'M7 -44C22 -30 36 -10 42 13L7 13Z' + 'M-7 -34L-7 13L-36 13C-26 0 -15 -16 -7 -34Z',
);

export const risingRays = unit(
  Array.from({ length: 7 }, (_, i) => {
    const a = -90 + i * 30;
    if (i === 0 || i === 6) return polygon(i ? [on(0, 24, 31, 76), on(0, 24, 50, 90), [31, 24]] : [[-31, 24], on(0, 24, 50, -90), on(0, 24, 31, -76)]);
    return polygon([on(0, 24, 31, a - 11), on(0, 24, 50, a), on(0, 24, 31, a + 11)]);
  }).join(''),
);
export const risingDisc = unit(`M-26 24${arc(0, 24, 26, -90, 90)}Z`);

export const starInHorns = unit(
  polygon(Array.from({ length: 10 }, (_, i) => on(27, 0, i % 2 ? 21 * 0.381966 : 21, i * 36))),
);
