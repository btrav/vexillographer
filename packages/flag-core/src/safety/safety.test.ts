import { describe, expect, it } from 'vitest';
import { setLayerColor } from '../edit';
import { FIXTURES, getFixture } from '../fixtures';
import { CHARGES } from '../charges';
import { createFromLayout, LAYOUTS } from '../layouts';
import { PALETTE } from '../palette';
import { REFERENCE_FLAGS } from '../reference';
import { LIMITS } from '../limits';
import { FlagDocSchema, type Charge, type FlagDoc, type Overlay } from '../schema';
import { checkCharges, checkDesign, checkName } from '.';
import { BLOCKLIST } from './blocklist';
import { findBlocked } from './design';
import { contains, rasterize } from './raster';

const single = { type: 'single' } as const;
const charge = (id: string, kind: string, over: Partial<Charge> = {}): Charge => ({
  id, charge: kind, x: 0.5, y: 0.5, size: 0.6, rotation: 0, arrangement: single, colors: [1], ...over,
});
const flag = (palette: string[], over: Partial<FlagDoc> = {}): FlagDoc => {
  const doc: FlagDoc = {
    v: 1, name: '', ratio: { h: 3, w: 5 }, palette, field: { type: 'plain', colors: [0] }, overlays: [], charges: [], ...over,
  };
  const parsed = FlagDocSchema.safeParse(doc);
  expect(parsed.error).toBeUndefined();
  return doc;
};
const [RED, WHITE, BLACK, BLUE, GREEN, YELLOW] = ['#CE1126', '#FFFFFF', '#111111', '#0039A6', '#007A3D', '#FCD116'] as const;

describe('checkCharges', () => {
  it('counts every copy against the limits', () => {
    const row = (count: number) => ({ type: 'row' as const, count, spacing: 0.1, angle: 0 });
    const doc = (counts: number[]) => ({ charges: counts.map((n, i) => charge(`c-${i}`, 'disc', { arrangement: row(n) })) });
    expect(checkCharges({ charges: [charge('a', 'disc')] })).toEqual({
      ok: true, symbols: 1, groups: 1, symbolsLeft: LIMITS.chargeTotal - 1, groupsLeft: LIMITS.chargeGroups - 1,
    });
    expect(checkCharges(doc([50, 50])).ok).toBe(true);
    expect(checkCharges(doc([50, 50, 2]))).toMatchObject({ ok: false, symbolsLeft: 0 });
    expect(checkCharges(doc([51])).ok).toBe(false);
    expect(checkCharges(doc(Array(17).fill(2))).ok).toBe(false);
  });
});

describe('checkName', () => {
  it.each([
    '', 'My flag', 'Scunthorpe', 'Penistone', 'Niger', 'Nigeria', 'Montenegro', 'Río Negro', 'Negros Oriental', 'Middlesex',
    'Cockermouth', 'Clitheroe', 'Lightwater', 'Twatt', 'Shitterton', 'Bitche', 'Slutsk', 'Pakistan', 'Te Paki', 'Isis', 'Oxford Isis',
    'Aryan', 'Ashkenazi', 'Titicaca', 'Dickinson', 'Moby Dick', 'Snigger', 'niggardly', 'Shiite', 'Shiitake', 'Spicy', 'Spices', 'Spicer',
    'Assam', 'Class of 1988', 'Route 88', 'Highway 14', '1914-1988', 'Rappe', 'Grape', 'Drapes', 'Phuket', 'Fukuoka', 'Pornic', 'Dykes of Holland',
    'Islamic State of Afghanistan', 'White Sands', 'German Empire', 'Hoist and fly', 'Le Mans 24', 'A B C', 'U S A', 'Сосновка', 'Ελλάδα', '日本', '🚩', 'a'.repeat(60),
  ])('allows %j', (name) => expect(checkName(name)).toEqual({ ok: true }));

  it('allows every country name, in several languages', () => {
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
    for (const locale of ['en', 'de', 'fr', 'es', 'nl', 'pl', 'tr', 'fi', 'id', 'sv', 'ru']) {
      const names = new Intl.DisplayNames([locale], { type: 'region' });
      for (const a of letters) for (const b of letters) {
        const name = names.of(a + b)!;
        expect([locale, name, checkName(name).ok]).toEqual([locale, name, true]);
      }
    }
    for (const f of FIXTURES) expect(checkName(f.name).ok).toBe(true);
  });

  it.each([
    'fuck', 'FuckThis', 'FUUUUCK', 'f u c k', 'f.u.c.k', 'fück', 'ｆｕｃｋ', 'fu\u200Bck', 'fuсk' /* Cyrillic c */, 'my sh1t flag', 'Shitty', 'shiiiit',
    'n1gg3r', 'niggggers', 'f4gg0t', '$lut', 's1ut', 'Nazi', 'nazis', 'n4zi flag', 'Nazi88', 'Neo-Nazi', 'Hitler88', 'heilhitler', 'Sieg  Heil!',
    'White Power', 'white-power', 'WhitePower', 'KKK', 'K.K.K.', '1488', '14/88', '14 88', 'Blood & Soil blood and soil', 'Swastika', 'bitches',
  ])('stops %j', (name) => expect(checkName(name)).toEqual({ ok: false }));
});

describe('rasterizer', () => {
  it('fills areas in proportion, with holes and curves', () => {
    const share = (doc: FlagDoc, hex: string) => {
      const r = rasterize(doc, 150, 90);
      return r.cells.filter((c) => r.colors[c] === hex).length / r.cells.length;
    };
    expect(share(getFixture('france')!.doc, '#FFFFFF')).toBeCloseTo(1 / 3, 2);
    const disc = (Math.PI * 0.3 ** 2 * 3) / 5;
    expect(share(flag([RED, WHITE], { charges: [charge('d', 'disc')] }), WHITE)).toBeCloseTo(disc, 2);
    expect(share(flag([RED, WHITE], { charges: [charge('r', 'ring')] }), WHITE)).toBeCloseTo(disc * (1 - 0.72 ** 2), 2);
  });

  it('knows inside from outside', () => {
    const box = { layerId: 'x', d: 'M0 0L10 0L10 10L0 10ZM3 3L3 7L7 7L7 3Z', fill: RED, role: 'field' as const };
    expect([contains(box, 1, 1), contains(box, 5, 5), contains(box, 11, 5)]).toEqual([true, false, false]);
  });
});

describe('checkDesign leaves ordinary flags alone', () => {
  it.each(FIXTURES.map((f) => [f.id, f.doc] as const))('%s', (_, doc) => expect(findBlocked(doc)).toBeNull());

  it.each(LAYOUTS.map((l) => [l.id, l] as const))('the %s layout', (_, l) => {
    for (const variant of l.variants.length ? l.variants.map((v) => v.id) : [undefined]) {
      expect(findBlocked(l.create([], { variant }))).toBeNull();
    }
  });

  it('every reference flag', () => {
    expect(REFERENCE_FLAGS.filter((f) => findBlocked(f.doc)).map((f) => f.id)).toEqual([]);
  }, 60_000);

  it('every symbol on a plain field, and all but two on a white disc on red', () => {
    const blocked: string[] = [];
    for (const { id } of CHARGES) {
      for (const palette of [[WHITE, BLACK], [RED, WHITE], [RED, BLACK], [BLACK, WHITE], [WHITE, RED]]) {
        for (const size of [0.4, 0.8]) expect([id, findBlocked(flag(palette, { charges: [charge('a', id, { size })] }))]).toEqual([id, null]);
      }
      for (const size of [0.3, 0.45, 0.6]) {
        const doc = flag([RED, WHITE, BLACK], { charges: [charge('d', 'disc', { size: 0.7 }), charge('a', id, { size, colors: [2] })] });
        if (findBlocked(doc)) blocked.push(id);
      }
    }
    // An eagle or a cross, in black. The same in other colors is fine, as the next cases show.
    expect([...new Set(blocked)].sort()).toEqual(['cross', 'eagle']);
  });

  it('fixtures and layouts in random colors', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const docs = [...FIXTURES.map((f) => f.doc), ...LAYOUTS.map((l) => l.create())];
    for (let i = 0; i < 1500; i++) {
      const base = docs[i % docs.length]!;
      const doc = { ...base, palette: base.palette.map(() => PALETTE[random(PALETTE.length)]!.hex) };
      expect([i, findBlocked(doc)]).toEqual([i, null]);
    }
  }, 30_000);

  const cross = (width: number, x?: number): Overlay =>
    x === undefined ? { id: 'cross', type: 'cross', width, color: 1 } : { id: 'cross', type: 'nordic-cross', x, width, color: 1 };
  const starRing = charge('stars', 'star-5', { size: 0.12, arrangement: { type: 'ring', count: 12, radius: 0.33, start: 0, orient: 'upright' } });
  it.each<[string, FlagDoc]>([
    ['German Empire', createFromLayout('horizontal-triband', [BLACK, WHITE, RED])],
    ['Yemen', createFromLayout('horizontal-triband', [RED, WHITE, BLACK])],
    ['black cross edged white on red', flag([RED, BLACK, WHITE], { overlays: [{ ...cross(0.12, 0.36), fimbriation: { color: 2, width: 0.05 } }] })],
    ['black cross edged yellow on red', flag([RED, BLACK, YELLOW], { overlays: [{ ...cross(0.12, 0.36), fimbriation: { color: 2, width: 0.05 } }] })],
    ['black cross on white', flag([WHITE, BLACK], { overlays: [cross(0.2)] })],
    ['white cross on black', flag([BLACK, WHITE], { overlays: [cross(0.2)] })],
    ['white cross couped on red', flag([RED, WHITE], { charges: [charge('c', 'cross')] })],
    ['black cross couped on white', flag([WHITE, BLACK], { charges: [charge('c', 'cross')] })],
    ['white disc on red', flag([RED, WHITE], { charges: [charge('d', 'disc')] })],
    ['white disc on black', flag([BLACK, WHITE], { charges: [charge('d', 'disc')] })],
    ['red crescent and star on a white disc', flag([RED, WHITE], {
      charges: [charge('d', 'disc'), charge('m', 'crescent', { size: 0.45, colors: [0] }), charge('s', 'star-5', { size: 0.2, colors: [0] })],
    })],
    ['black star on a white disc on red', flag([RED, WHITE, BLACK], { charges: [charge('d', 'disc'), charge('s', 'star-5', { size: 0.45, colors: [2] })] })],
    ['red cross on a white disc on blue', flag([BLUE, WHITE, RED], { charges: [charge('d', 'disc'), charge('c', 'cross', { size: 0.4, colors: [2] })] })],
    ['green cross on a white disc on green', flag([GREEN, WHITE], { charges: [charge('d', 'disc'), charge('c', 'cross', { size: 0.4, colors: [0] })] })],
    ['white sun cross on blue', flag([BLUE, WHITE], { charges: [charge('r', 'ring'), charge('c', 'cross')] })],
    ['white eagle on red', flag([RED, WHITE], { charges: [charge('e', 'eagle')] })],
    ['gold eagle on a white disc on red', flag([RED, WHITE, YELLOW], { charges: [charge('d', 'disc'), charge('e', 'eagle', { size: 0.5, colors: [2] })] })],
    ['black eagle on a yellow disc on blue', flag([BLUE, YELLOW, BLACK], { charges: [charge('d', 'disc'), charge('e', 'eagle', { size: 0.5, colors: [2] })] })],
    ['black eagle on red, white and black', { ...createFromLayout('horizontal-triband', [RED, WHITE, BLACK]), charges: [charge('e', 'eagle', { size: 0.3, colors: [2] })] }],
    ['black eagle over a red star', flag([WHITE, BLACK, RED], { charges: [charge('e', 'eagle', { y: 0.4, size: 0.5 }), charge('s', 'star-5', { y: 0.8, size: 0.2, colors: [2] })] })],
    ['black cog on a white disc on red', flag([RED, WHITE, BLACK], { charges: [charge('d', 'disc'), charge('c', 'cog', { size: 0.5, colors: [2] })] })],
    ['white cross on a red cog', flag([WHITE, RED], { charges: [charge('c', 'cog'), charge('x', 'cross', { size: 0.3, colors: [0] })] })],
    ['blue wheel on white', flag([WHITE, BLUE], { charges: [charge('w', 'wheel')] })],
    ['twelve stars', flag([BLUE, YELLOW], { charges: [starRing] })],
    ['blue saltire edged white on red', flag([RED, BLUE, WHITE], { overlays: [{ id: 's', type: 'saltire', width: 0.2, color: 1, fimbriation: { color: 2, width: 0.04 } }] })],
    ['one star on a saltire', flag([RED, BLUE, WHITE], { overlays: [{ id: 's', type: 'saltire', width: 0.2, color: 1 }], charges: [charge('st', 'star-5', { size: 0.2, colors: [2] })] })],
    ['St. George with a canton', flag([WHITE, RED, BLUE], { overlays: [cross(0.15), { id: 'canton', type: 'canton', w: 0.4, h: 0.4, color: 2 }] })],
    ['five crosses', flag([WHITE, RED], {
      overlays: [cross(0.2)],
      charges: [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(([x, y], i) => charge(`c-${i}`, 'cross', { x: x!, y: y!, size: 0.2 })),
    })],
    ['a block of nine squares', flag([WHITE, BLACK], {
      charges: [-1, 0, 1].map((r) => charge(`r-${r + 1}`, 'square', { y: 0.5 + r * 0.16, size: 0.2, arrangement: { type: 'row', count: 3, spacing: 0.16, angle: 0 } })),
    })],
    ['a plus of squares', flag([WHITE, BLACK], {
      charges: [0, 90].map((angle) => charge(`r-${angle}`, 'square', { size: 0.2, arrangement: { type: 'row', count: 5, spacing: 0.16, angle } })),
    })],
  ])('%s', (_, doc) => expect(findBlocked(doc)).toBeNull());
});

describe('checkDesign stops', () => {
  it('its own references, also mirrored', () => {
    for (const entry of BLOCKLIST) {
      for (const ref of entry.refs.filter((_, i) => entry.refs.length < 10 || i % 5 === 0)) {
        const doc = FlagDocSchema.parse(entry.id === 'cross-through-disc' ? { ...ref, palette: [BLACK, WHITE] } : ref);
        expect([entry.id, checkDesign(doc)]).toEqual([entry.id, { blocked: true }]);
        const mirrored: FlagDoc = {
          ...doc,
          overlays: doc.overlays.map((o) => ('x' in o ? { ...o, x: 1 - o.x } : o)),
          charges: doc.charges.map((c) => ({ ...c, x: 1 - c.x, rotation: -c.rotation })),
        };
        if (!doc.overlays.some((o) => o.type === 'canton')) expect([entry.id, checkDesign(mirrored).blocked]).toEqual([entry.id, true]);
      }
    }
  }, 30_000);

  const emblem = (field: string, disc: string, mark: string, over: Partial<Charge> = {}, ratio = { h: 3, w: 5 }) =>
    flag([field, disc, mark], { ratio, charges: [charge('d', 'disc', { size: 0.7 }), charge('c', 'cross', { size: 0.5, rotation: 45, colors: [2], ...over })] });
  it.each<[string, FlagDoc]>([
    ['the plain version', emblem(RED, WHITE, BLACK)],
    ['upright', emblem(RED, WHITE, BLACK, { rotation: 0 })],
    ['at an odd angle', emblem(RED, WHITE, BLACK, { rotation: 33 })],
    ['a small one', emblem(RED, WHITE, BLACK, { size: 0.36 })],
    ['other shades', emblem('#B22234', '#F0EDE0', '#2A2A2A')],
    ['a blue field', emblem(BLUE, WHITE, BLACK)],
    ['a yellow disc', emblem(RED, YELLOW, BLACK)],
    ['dark and light swapped', emblem(RED, BLACK, WHITE)],
    ['a square flag', emblem(RED, WHITE, BLACK, {}, { h: 1, w: 1 })],
    ['a long flag', emblem(RED, WHITE, BLACK, {}, { h: 1, w: 2 })],
  ])('a dark cross on a light disc: %s', (_, doc) => expect(findBlocked(doc)).toBe('cross-on-disc'));

  it('a black cross on a white disc on black', () => {
    expect(findBlocked(emblem(BLACK, WHITE, '#1A1A1A'))).toBe('cross-through-disc');
  });

  it.each<[string, FlagDoc]>([
    ['eagle-on-disc', flag([RED, WHITE, BLACK], { charges: [charge('d', 'disc', { size: 0.7 }), charge('e', 'eagle', { size: 0.5, colors: [2] })] })],
    ['eagle-on-disc', flag(['#B22234', '#F0EDE0', '#2A2A2A'], { ratio: { h: 1, w: 2 }, charges: [charge('d', 'disc', { size: 0.6 }), charge('e', 'eagle', { size: 0.45, colors: [2] })] })],
    ['eagle-with-cross', flag([WHITE, BLACK], {
      charges: [charge('e', 'eagle', { y: 0.4, size: 0.5 }), charge('r', 'ring', { y: 0.72, size: 0.3 }), charge('c', 'cross', { y: 0.72, size: 0.18, rotation: 45 })],
    })],
    ['cog-and-cross', flag([RED, WHITE, BLACK], {
      charges: [charge('d', 'disc', { size: 0.8 }), charge('w', 'cog', { size: 0.65, colors: [2] }), charge('c', 'cross', { size: 0.4, rotation: 45 })],
    })],
  ])('%s, made with the larger library', (id, doc) => expect(findBlocked(doc)).toBe(id));

  const starred = (palette: string[], kind = 'star-5') => {
    const angle = (Math.atan2(3, 5) * 180) / Math.PI;
    return flag(palette, {
      overlays: [{ id: 's', type: 'saltire', width: 0.18, color: 1, fimbriation: { color: 2, width: 0.03 } }],
      charges: [angle, -angle].map((a, i) => charge(`s-${i}`, kind, { size: 0.12, colors: [2], arrangement: { type: 'row', count: 6, spacing: 0.28, angle: a } })),
    });
  };
  it('a starred saltire on red, or in black and gray, but not in other colors', () => {
    expect(findBlocked(starred([RED, BLUE, WHITE]))).toBe('starred-saltire');
    expect(findBlocked(starred([RED, '#0B1F4B', WHITE], 'star-6'))).toBe('starred-saltire');
    expect(findBlocked(starred(['#777777', BLACK, WHITE]))).toBe('starred-saltire');
    expect(findBlocked(starred([GREEN, BLUE, WHITE]))).toBeNull();
  });

  // Built from rows of squares. The charge library itself has no such symbol.
  const hooked = (turn: number, mirror: boolean, colors: [string, string], fill = 1) => {
    const unit = 0.12;
    const runs: Array<[row: number, from: number, to: number]> = [[0, 0, 0], [0, 2, 4], [1, 0, 0], [1, 2, 2], [2, 0, 4], [3, 2, 2], [3, 4, 4], [4, 0, 2], [4, 4, 4]];
    const t = (turn * Math.PI) / 180;
    const s = mirror ? -1 : 1;
    return flag([...colors], {
      charges: runs.map(([row, from, to], i) => {
        const [dx, dy] = [((from + to) / 2 - 2) * unit * s, (row - 2) * unit];
        const place = {
          x: 0.5 + ((dx * Math.cos(t) - dy * Math.sin(t)) * 3) / 5,
          y: 0.5 + dx * Math.sin(t) + dy * Math.cos(t),
          size: unit * 1.25 * fill,
          rotation: turn,
        };
        const count = to - from + 1;
        return charge(`r-${i}`, 'square', count > 1 ? { ...place, arrangement: { type: 'row', count, spacing: unit, angle: turn } } : place);
      }),
    });
  };
  it.each([0, 20, 45, 71])('a hooked cross laid out from squares, turned %i degrees', (turn) => {
    for (const mirror of [false, true]) {
      expect(findBlocked(hooked(turn, mirror, [WHITE, BLACK]))).toBe('hooked-cross');
      expect(findBlocked(hooked(turn, mirror, [GREEN, YELLOW]))).toBe('hooked-cross');
    }
    expect(findBlocked(hooked(turn, false, [RED, BLACK], 0.93))).toBe('hooked-cross');
  });

  it('and recoloring out of the pattern lifts the block', () => {
    const doc = emblem(RED, WHITE, BLACK);
    expect(checkDesign(setLayerColor(doc, 'c', GREEN)).blocked).toBe(false);
  });
});
