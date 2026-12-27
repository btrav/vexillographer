/**
 * What is behind the flag in the Waving and No wind views: a plain wall or one of five places. The places are
 * drawn here, once per size, on a canvas behind the flag. They are places, not decoration: they look the same in
 * the light and the dark theme, and they never change the light on the cloth. Only the visitor can, at dusk: see evening.ts.
 */

export type BackgroundId = 'gray' | 'overcast' | 'blue-sky' | 'trees' | 'dusk' | 'building';

export interface Background {
  readonly id: BackgroundId;
  readonly name: string;
  readonly fact: string;
  /** Said only in the dry voice. */
  readonly dry: string;
}

export const BACKGROUNDS: readonly Background[] = [
  { id: 'gray', name: 'Gray', fact: 'Gray favors no color.', dry: 'It has been asked to, repeatedly.' },
  { id: 'overcast', name: 'Overcast', fact: 'A white field has little edge against a white sky.', dry: 'The cloud was not consulted.' },
  { id: 'blue-sky', name: 'Blue sky', fact: 'Light blue fields fade into a clear sky.', dry: 'The sky was here first.' },
  { id: 'trees', name: 'Trees', fact: 'Green fields lose their outline against leaves.', dry: 'The trees were not planted as a test.' },
  { id: 'dusk', name: 'Dusk', fact: 'Navy, black and dark green sink into the evening.', dry: 'It is late.' },
  { id: 'building', name: 'Building', fact: 'Gray and tan fields blend into masonry.', dry: 'The building has seniority.' },
];

const KEY = 'vexillographer:background';
let chosen: BackgroundId | undefined;
let eveningOn = false;

/** The choice shared by both views: made in this visit, or remembered on this device from an earlier one. */
export function readBackground(): BackgroundId {
  if (chosen) return chosen;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. The choice then lasts for this visit only.
  }
  return (chosen = BACKGROUNDS.find(({ id }) => id === saved)?.id ?? 'gray');
}

export function saveBackground(id: BackgroundId): void {
  chosen = id;
  if (id !== 'dusk') eveningOn = false;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // As above.
  }
}

/**
 * Whether the flag stands in evening light. Never stored, so that nobody comes back to shifted colors, and off
 * again as soon as another background is chosen.
 */
export const readEvening = (): boolean => eveningOn && readBackground() === 'dusk';

export function saveEvening(on: boolean): void {
  eveningOn = on;
}

type Ctx = CanvasRenderingContext2D;

export interface Place {
  readonly width: number;
  readonly height: number;
  /** Height of the ground at the bottom, up to the horizon. 0 looks up, past it. */
  readonly ground: number;
  /** Height of the distant hills. */
  readonly ridge: number;
}

/** The same sequence every time, so that a place looks the same on every visit. */
const random = (state: number) => () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

function sheet(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

/** A color for each step from `top` to `bottom`. */
function shade(ctx: Ctx, width: number, top: number, bottom: number, stops: ReadonlyArray<readonly [number, string]>): void {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, top, width, bottom - top);
}

/** Out of focus: drawn small and shown large, in two steps. Safari has no canvas filters. */
function soft(ctx: Ctx, { width, height }: Place, by: number, draw: (ctx: Ctx) => void): void {
  const tiny = sheet(width / by, height / by);
  tiny.scale(1 / by, 1 / by);
  draw(tiny);
  const middle = sheet((width / by) * 2, (height / by) * 2);
  middle.drawImage(tiny.canvas, 0, 0, middle.canvas.width, middle.canvas.height);
  ctx.drawImage(middle.canvas, 0, 0, width, height);
}

/** Clouds, or masses of leaves: four octaves of noise in one color, with patches about `across` by `down` pixels. */
function clouds(ctx: Ctx, width: number, height: number, seed: number, color: readonly [number, number, number], alpha: number, across: number, down: number): void {
  const step = 6;
  const small = sheet(Math.ceil(width / step), Math.ceil(height / step));
  const { width: w, height: h } = small.canvas;
  const image = small.createImageData(w, h);
  const lattice = Array.from({ length: 4096 }, random(seed));
  const at = (x: number, y: number) => lattice[((y & 63) << 6) | (x & 63)]!;
  const noise = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [a, b] = [smooth(x - i), smooth(y - j)];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < h; y++) {
    // Clouds near the horizon are far away, and smaller.
    const near = 0.55 + 0.9 * (1 - y / h);
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let [size, often] = [0.5, 1];
      for (let octave = 0; octave < 4; octave++) {
        sum += size * noise(((x * step) / across / near) * often + octave * 9, ((y * step) / down / near) * often + octave * 5);
        size /= 2;
        often *= 2.1;
      }
      image.data.set([...color, 255 * alpha * smooth(Math.min(1, Math.max(0, (sum - 0.3) / 0.4)))], (y * w + x) * 4);
    }
  }
  small.putImageData(image, 0, 0);
  ctx.drawImage(small.canvas, 0, 0, width, height);
}

/** Two rows of hills in the haze. They give the eye a scale and stay far below the flag. */
function hills(ctx: Ctx, place: Place, front: string, back: string): void {
  const { width, height, ground, ridge } = place;
  const base = height - ground;
  soft(ctx, place, 1.5, (s) => {
    for (const [color, tall, n] of [[back, ridge, 1], [front, ridge * 0.66, 2]] as const) {
      const r = random(93 + n);
      // One shape for the whole row: many that overlap would leave faint ribs where their edges meet.
      s.beginPath();
      s.rect(0, base - tall * 0.42, width, tall * 0.42 + 1);
      for (let x = -20; x < width + 20; ) {
        const rise = 0.6 + 0.26 * Math.sin(x / 97 + n * 2 + 3) + 0.14 * Math.sin(x / 31 + n) + 0.08 * Math.sin(x / 11);
        const q = ridge * (0.1 + 0.13 * r());
        const top = base - tall * rise + q * r() * 0.6;
        s.moveTo(x + q * 1.5, top);
        s.ellipse(x, top, q * 1.5, q * 1.1, 0, 0, 2 * Math.PI);
        s.rect(x - q, base - tall * rise + q * 0.5, q * 2.4, ridge);
        x += q * 0.9;
      }
      s.fillStyle = color;
      s.fill();
    }
  });
}

/** Trunks and points of light between the leaves, all out of focus. */
function woods(ctx: Ctx, place: Place, horizon: number): void {
  const { width } = place;
  const r = random(6);
  clouds(ctx, width, horizon, 6, [33, 47, 31], 0.85, 170, 150);
  clouds(ctx, width, horizon, 12, [124, 143, 88], 0.6, 130, 90);
  clouds(ctx, width, horizon, 17, [36, 50, 33], 0.55, 62, 56);
  soft(ctx, place, 9, (s) => {
    s.fillStyle = 'rgb(30 34 24 / 0.5)';
    for (let i = 0; i < 9; i++) {
      const x = (width * (i + 0.2 + 0.7 * r())) / 9;
      const thick = 5 + 9 * r();
      s.beginPath();
      s.moveTo(x - thick * 0.5, horizon * 0.35);
      s.lineTo(x + thick * 0.5, horizon * 0.35);
      s.lineTo(x + thick * 0.9, horizon + 4);
      s.lineTo(x - thick * 0.9, horizon + 4);
      s.fill();
    }
  });
  clouds(ctx, width, horizon, 24, [86, 106, 64], 0.6, 90, 70);
  soft(ctx, place, 4, (s) => {
    for (let i = 0; i < 150; i++) {
      const size = 4 + 9 * r();
      const y = horizon * r() ** 1.4;
      s.fillStyle = `rgba(${168 + 20 * r()}, ${182 + 12 * r()}, ${128 + 20 * r()}, ${0.05 + 0.13 * r()})`;
      s.beginPath();
      s.arc(r() * width, y, size, 0, 2 * Math.PI);
      s.fill();
    }
  });
}

/**
 * A stone front with its windows in rows, a cornice and a strip of sky. With a ground it stands a little beyond
 * the farthest flag; without one the viewer is near it and looks up.
 */
function building(ctx: Ctx, place: Place, base: number): void {
  const { width, height, ground } = place;
  const roof = height * 0.075;
  // Down to the ground in whole storeys; without a ground, the lowest one runs out of the picture.
  const storey = ground ? (base - roof) / Math.round((base - roof) / (ground * 0.7)) : height * 0.29;
  // Whole bays, so that the mirrored view goes on in the same rhythm.
  const bays = Math.max(3, Math.round(width / (storey * 0.86)));
  const bay = width / bays;
  const u = storey / 100;
  shade(ctx, width, 0, roof + 2, [[0, '#bfc6cb'], [1, '#d0d4d5']]);
  shade(ctx, width, roof, base, [[0, '#b9af9f'], [1, '#a69c8c']]);
  soft(ctx, place, Math.max(1.6, (ground ? 3.4 : 2.8) * u), (s) => {
    const r = random(31);
    const box = (color: string, x: number, y: number, w: number, h: number) => {
      s.fillStyle = color;
      s.fillRect(x, y, w, h);
    };
    for (let top = roof + (ground ? 0 : 22 * u); top < base - 1; top += storey) {
      // Courses of stone, each a little different.
      for (let y = 0; y < 5; y++) box(r() < 0.5 ? 'rgb(255 248 236 / 0.05)' : 'rgb(70 58 44 / 0.05)', 0, top + y * 20 * u, width, 20 * u);
      box('rgb(255 250 240 / 0.28)', 0, top, width, 5 * u);
      box('rgb(70 60 48 / 0.28)', 0, top + 5 * u, width, 3 * u);
      for (let i = 0; i < bays; i++) {
        const x = (i + 0.5) * bay;
        const y = top + 22 * u;
        box('#c8bfb0', x - 23 * u, y - 6 * u, 46 * u, 72 * u);
        box(`rgb(${112 + 10 * r()} 116 117)`, x - 16 * u, y, 32 * u, 62 * u);
        // The reveal is in shade, the panes reflect some sky.
        box('rgb(40 42 44 / 0.3)', x - 16 * u, y, 32 * u, 5 * u);
        box(`rgb(190 200 206 / ${0.08 + 0.16 * r()})`, x - 16 * u, y + 5 * u, 32 * u, 22 * u);
        box('#b9b1a4', x - 1.5 * u, y, 3 * u, 62 * u);
        box('#b9b1a4', x - 16 * u, y + 25 * u, 32 * u, 3 * u);
        box('#cfc7b9', x - 27 * u, y + 62 * u, 54 * u, 6 * u);
        box('rgb(70 60 48 / 0.32)', x - 25 * u, y + 68 * u, 50 * u, 4 * u);
      }
    }
    // The cornice, and its shadow on the wall.
    box('#cbc3b5', 0, roof, width, 12 * u);
    box('#b0a797', 0, roof + 8 * u, width, 5 * u);
    box('rgb(60 50 40 / 0.35)', 0, roof + 13 * u, width, 8 * u);
    if (ground) box('#8f8678', 0, base - 9 * u, width, 9 * u);
  });
}

/** Faint noise, point by point, so that slow gradients do not show as bands. */
function grain(ctx: Ctx): void {
  const r = random(7);
  const tile = sheet(128, 128);
  const image = tile.createImageData(128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = r() + r() - 1;
    image.data.fill(v > 0 ? 255 : 0, i, i + 3);
    image.data[i + 3] = Math.abs(v) * 5;
  }
  tile.putImageData(image, 0, 0);
  ctx.resetTransform();
  ctx.fillStyle = ctx.createPattern(tile.canvas, 'repeat')!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** Sky from top to horizon, the ground from the horizon down, and the hills: front, back. */
const COLORS: Record<Exclude<BackgroundId, 'gray'>, { sky: ReadonlyArray<readonly [number, string]>; ground: readonly [string, string]; hills?: readonly [string, string] }> = {
  // Never as bright as white cloth in the light.
  overcast: { sky: [[0, '#d5d9dc'], [0.55, '#e1e4e6'], [1, '#e9ebeb']], ground: ['#b7b9b7', '#a3a5a3'], hills: ['#a4aaad', '#bcc2c5'] },
  'blue-sky': { sky: [[0, '#5b97d0'], [0.45, '#7db0de'], [0.8, '#a6cbe8'], [1, '#c3dcee']], ground: ['#b3b6b2', '#9ea19d'], hills: ['#7f98a6', '#9cb6c7'] },
  trees: { sky: [[0, '#61764f'], [0.55, '#4a5f3e'], [1, '#33442f']], ground: ['#7e8a70', '#6e7962'] },
  building: { sky: [[0, '#b9af9f'], [1, '#a69c8c']], ground: ['#a19d96', '#8d8982'] },
  dusk: { sky: [[0, '#20283f'], [0.4, '#343b57'], [0.7, '#5d5468'], [0.88, '#8a6a69'], [1, '#a9806c']], ground: ['#33343d', '#25262d'], hills: ['#1b1e2a', '#34354a'] },
};

/** Paint a background over the whole canvas. `scale` is the number of its points in a pixel of `place`. */
export function paintBackground(ctx: Ctx, id: BackgroundId, place: Place, scale: number): void {
  const { width, height, ground } = place;
  const horizon = height - ground;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  if (id === 'gray') {
    // The wall itself shows through, in the gray of the theme. Only the floor needs a line.
    ctx.fillStyle = 'rgb(134 134 134 / 0.68)';
    if (ground) ctx.fillRect(0, horizon, width, 1);
    return;
  }
  const colors = COLORS[id];
  shade(ctx, width, 0, horizon, colors.sky);
  if (id === 'overcast') {
    clouds(ctx, width, horizon, 3, [190, 196, 201], 0.42, 300, 80);
    clouds(ctx, width, horizon, 8, [238, 240, 241], 0.4, 210, 60);
  } else if (id === 'blue-sky') clouds(ctx, width, horizon, 5, [236, 243, 249], 0.13, 560, 60);
  else if (id === 'dusk') clouds(ctx, width, horizon, 7, [26, 30, 48], 0.4, 420, 40);
  else if (id === 'trees') woods(ctx, place, horizon);
  if (ground) shade(ctx, width, horizon, height, [[0, colors.ground[0]], [1, colors.ground[1]]]);
  // Its foot is as far below the eyes as that of the farthest pole, or nearly.
  if (id === 'building') building(ctx, place, horizon + ground * 0.14);
  if (colors.hills) hills(ctx, place, ...colors.hills);
  grain(ctx);
}
