import { beforeAll, describe, expect, it, vi } from 'vitest';
import { detectLayout, LAYOUTS } from '../layouts';
import { migrate } from '../migrate';
import { getSwatch, PALETTE } from '../palette';
import { listParts } from '../parts';
import { SUBNATIONAL_FLAGS } from '../reference';
import { checkDesign } from '../safety';
import type { FlagDoc } from '../schema';
import { findRelatives, isTwin, prepareReference } from '../similarity';
import { isLight, lightShare, partAreas, randomFlag, seededRandom, tinctureClashes, tincturePairs } from '.';
import { lastResort } from './surprise';

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const [WHITE, YELLOW, SKY] = (['white', 'yellow', 'light-blue'] as const).map((id) => getSwatch(id).hex) as [string, string, string];
/** Layouts in which every way to share out light and dark is about even. */
const EVEN = new Set([
  'bicolor', 'quartered', 'diagonal', 'spanish-fess', 'canadian-pale', 'per-saltire', 'pile', 'checky', 'gyronny', 'wavy-stripes', 'pile-bicolor',
]);

interface Made {
  doc: FlagDoc;
  attempts: number;
}
/** What the app does: no twins, and nothing on the blocklist. */
function make(seed: number, options: Parameters<typeof randomFlag>[1] = {}): Made {
  let attempts = 1;
  const taken = (flag: FlagDoc) => (isTwin(flag) || checkDesign(flag).blocked) && attempts++ > 0;
  return { doc: randomFlag(seededRandom(seed), { ...options, taken }), attempts };
}

/** As a visitor gets them, any layout. */
let any: Made[];
/** Eighty of each layout. */
let each: Array<Made & { id: string }>;
beforeAll(() => {
  prepareReference(Infinity, SUBNATIONAL_FLAGS);
  any = Array.from({ length: 5200 }, (_, i) => make(i));
  each = LAYOUTS.flatMap((l, n) => Array.from({ length: 80 }, (_, i) => ({ id: l.id, ...make(100_000 + n * 100 + i, { layout: l.id }) })));
});

const share = <T,>(items: readonly T[], test: (item: T) => boolean) => items.filter(test).length / items.length;
const lightsOf = (doc: FlagDoc) => doc.palette.filter(isLight);

describe('randomFlag', () => {
  it('never sets light beside light or dark beside dark, in any layout', () => {
    for (const { id, doc } of each) {
      expect([id, tinctureClashes(doc)]).toEqual([id, []]);
      expect(detectLayout(doc)).toBe(id);
      expect(migrate(doc).ok).toBe(true);
    }
    for (const { doc } of any) expect(tinctureClashes(doc)).toEqual([]);
  });
  it('holds at the ends of the range of ratios too', () => {
    for (const ratio of [{ h: 2, w: 1 }, { h: 1, w: 1 }, { h: 1, w: 4 }]) {
      LAYOUTS.forEach((l, i) => {
        for (let k = 0; k < 4; k++) {
          const { doc } = make(i * 4 + k, { layout: l.id, ratio });
          expect([l.id, tinctureClashes(doc), isTwin(doc)]).toEqual([l.id, [], false]);
        }
      });
    }
  });
  it('gives the same flag for the same seed', () => {
    expect(make(7)).toEqual(make(7));
    // Whatever ratio came before.
    const before = make(9, { ratio: { h: 2, w: 3 } });
    make(9, { ratio: { h: 1, w: 2 } });
    expect(make(9, { ratio: { h: 4, w: 6 } }).doc).toEqual({ ...before.doc, ratio: { h: 4, w: 6 } });
    expect(make(7)).not.toEqual(make(8));
  });

  it('is never a twin of any real flag, nor of our simplified drawing of one', () => {
    [...any, ...each].forEach(({ doc }, i) => {
      expect(isTwin(doc)).toBe(false);
      // The list that the visitor reads agrees. It is slower, so not every flag is held against it.
      if (i % 15 === 0) expect(findRelatives(doc, { limit: Infinity }).filter((r) => r.band === 'Twin' || r.score === 1)).toEqual([]);
      expect(checkDesign(doc).blocked).toBe(false);
      // The flags that are left out of the comparison are all bare fields.
      expect(doc.palette.length).toBeGreaterThan(1);
    });
    expect(Math.max(...[...any, ...each].map((m) => m.attempts))).toBeLessThan(60);
    // The check is worth its while.
    expect(share(any, (m) => m.attempts > 1)).toBeGreaterThan(0.05);
  });
  it('ends on a free design when everything is taken', () => {
    let asked = 0;
    const doc = randomFlag(seededRandom(1), { name: 'Test', ratio: { h: 3, w: 5 }, taken: () => ++asked > 0 });
    expect(asked).toBe(60);
    expect(doc).toEqual(lastResort({ name: 'Test', ratio: { h: 3, w: 5 } }));
    for (const [h, w] of [[2, 1], [1, 1], [4, 5], [2, 3], [3, 5], [10, 19], [1, 2], [1, 3], [1, 4]] as const) {
      const last = lastResort({ ratio: { h, w } });
      expect([isTwin(last), checkDesign(last).blocked, tinctureClashes(last)]).toEqual([false, false, []]);
    }
  });

  it('picks white, yellow and light blue about 60, 20 and 20 times in a hundred', () => {
    const within = (used: readonly string[]) => {
      for (const [hex, part] of [[WHITE, 0.6], [YELLOW, 0.2], [SKY, 0.2]] as const) {
        expect(Math.abs(share(used, (x) => x === hex) - part), hex).toBeLessThan(0.03);
      }
    };
    // Every light color of every flag, and then the one that covers most of each flag.
    within(any.flatMap((m) => lightsOf(m.doc)));
    within(any.map(({ doc }) => {
      const areas = partAreas(doc);
      const covers = (hex: string) => listParts(doc).reduce((sum, p) => sum + (p.hex === hex ? areas.get(p.layerId)! : 0), 0);
      return lightsOf(doc).reduce((best, hex) => (covers(hex) > covers(best) ? hex : best));
    }));
  });
  it('keeps two light colors apart', () => {
    const two = [...any, ...each].filter((m) => lightsOf(m.doc).length > 1);
    expect(two.length).toBeGreaterThan(100);
    for (const { doc } of two) {
      expect(lightsOf(doc)).toHaveLength(2);
      expect(lightsOf(doc)).toContain(WHITE);
      const hex = new Map(listParts(doc).map((p) => [p.layerId, p.hex]));
      for (const [a, b] of tincturePairs(doc)) if (isLight(hex.get(a)!) && isLight(hex.get(b)!)) expect(hex.get(a)).toBe(hex.get(b));
    }
  });

  it('uses light colors mostly as accents', () => {
    const shares = any.map((m) => ({ even: EVEN.has(detectLayout(m.doc)!), light: lightShare(m.doc) }));
    const free = shares.filter((s) => !s.even);
    const median = (all: typeof shares) => all.map((s) => s.light).sort((a, b) => a - b)[all.length >> 1]!;
    expect(median(shares)).toBeLessThan(0.43);
    expect(median(free)).toBeLessThan(0.38);
    expect(share(free, (s) => s.light > 0.5)).toBeLessThan(0.2);
    // A light field stays possible.
    expect(share(free, (s) => s.light > 0.54)).toBeGreaterThan(0.1);
    for (const { id, doc } of each) if (EVEN.has(id)) expect(Math.abs(lightShare(doc) - 0.5), id).toBeLessThan(0.041);
  });
  it('varies: two to four colors, every swatch, every layout', () => {
    const palettes = any.map((m) => [...m.doc.palette].sort());
    for (const p of palettes) expect(p.length >= 2 && p.length <= 4).toBe(true);
    for (const n of [2, 3, 4]) expect(share(palettes, (p) => p.length === n), `${n} colors`).toBeGreaterThan(0.05);
    expect(new Set(palettes.map(String)).size).toBeGreaterThan(200);
    const layouts = any.map((m) => detectLayout(m.doc));
    for (const l of LAYOUTS) expect(share(layouts, (id) => id === l.id), l.id).toBeGreaterThan(0.015);
    for (const s of PALETTE) expect(share(palettes, (p) => p.includes(s.hex)), s.id).toBeGreaterThan(0.06);
  });
});
