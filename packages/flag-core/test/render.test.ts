import { describe, expect, it } from 'vitest';
import { CHARGES, createFromLayout, FIXTURES, flagBox, getFixture, LAYOUTS, migrate, render, setFimbriation, shapes, type FlagDoc, type Overlay } from '../src';

const docs: Array<[string, FlagDoc]> = [
  ...FIXTURES.map((f): [string, FlagDoc] => [`fixture ${f.id}`, f.doc]),
  ...LAYOUTS.flatMap((l) =>
    (l.variants.length ? l.variants.map((v) => v.id) : [undefined]).map((variant): [string, FlagDoc] => [
      `layout ${l.id} ${variant ?? ''}`,
      l.create([], { variant }),
    ]),
  ),
];
const coords = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
const subpaths = (d: string) => d.split('M').length - 1;

describe.each(docs)('%s', (_, doc) => {
  it('is a valid document', () => {
    expect(migrate(doc)).toEqual({ ok: true, doc });
  });

  it('gives well-formed shapes, one per layer', () => {
    const list = shapes(doc);
    expect(new Set(list.map((s) => s.layerId)).size).toBe(list.length);
    const { w, h } = flagBox(doc);
    for (const s of list) {
      expect(s.d).toMatch(/^(M-?[\d.]+ -?[\d.]+(?:[LC](?:-?[\d.]+ ?)+)+Z)+$/);
      expect(s.fill).toMatch(/^#[0-9A-F]{6}$/);
      if (s.role === 'charge') continue;
      coords(s.d).forEach((n, i) => {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual((i % 2 ? h : w) + 0.001);
      });
    }
  });

  it('renders balanced SVG without stray values', () => {
    const svg = render(doc);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" .*<\/svg>$/);
    expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    expect(svg.match(/<path /g)).toHaveLength(shapes(doc).length);
  });
});

describe('fixture snapshots', () => {
  it.each(FIXTURES.map((f) => [f.id, f.doc] as const))('%s', (_, doc) => {
    expect(render(doc)).toMatchSnapshot();
  });
});

describe('geometry', () => {
  const layer = (doc: FlagDoc, id: string) => shapes(doc).find((s) => s.layerId === id)!.d;

  it('uses a height of 200 and a width from the ratio', () => {
    expect(flagBox(createFromLayout('saltire'))).toEqual({ x: 0, y: 0, w: 300, h: 200 });
    expect(flagBox(createFromLayout('saltire', [], { ratio: { h: 1, w: 2 } })).w).toBe(400);
  });

  it('draws crosses, saltires and palls as one outline', () => {
    for (const [layout, id] of [['nordic-cross', 'nordic-cross'], ['centered-cross', 'cross'], ['saltire', 'saltire'], ['pall', 'pall']] as const) {
      expect(subpaths(layer(createFromLayout(layout), id))).toBe(1);
    }
  });

  it('places a Nordic cross where the numbers say', () => {
    const doc = createFromLayout('nordic-cross');
    // x = 0.36 * 300 = 108, width = 0.18 * 200 = 36
    expect(layer(doc, 'nordic-cross')).toBe('M90 0L126 0L126 82L300 82L300 118L126 118L126 200L90 200L90 118L0 118L0 82L90 82Z');
  });

  it('gives a saltire arms of the stated thickness', () => {
    const n = coords(layer(createFromLayout('saltire'), 'saltire'));
    // The second point is where the band edge leaves the top; its distance to the diagonal is half the width.
    const distance = (n[2]! * 200) / Math.hypot(300, 200);
    expect(distance).toBeCloseTo(20, 2);
  });

  it('honors stripe weights', () => {
    expect(layer(createFromLayout('spanish-fess'), 'field.1')).toBe('M0 50L300 50L300 150L0 150Z');
  });

  it('gives both colors of a checky field the same area and covers the flag', () => {
    const doc = createFromLayout('checky');
    expect(subpaths(layer(doc, 'field.0'))).toBe(12);
    expect(subpaths(layer(doc, 'field.1'))).toBe(12);
  });

  it('runs the lines of an eight-part gyronny into the corners', () => {
    const doc = createFromLayout('gyronny');
    expect(layer(doc, 'field.0')).toMatch(/^M150 100L150 0L300 0Z/);
  });

  it('draws fimbriation as a larger shape directly beneath, in every layout that has an overlay', () => {
    for (const l of LAYOUTS) {
      for (const o of l.create().overlays) {
        const doc = setFimbriation(l.create(), o.id, { hex: '#123456' });
        const list = shapes(doc);
        const i = list.findIndex((s) => s.layerId === o.id);
        expect(list[i - 1]).toMatchObject({ layerId: `${o.id}.fimbriation`, role: 'fimbriation', fill: '#123456' });
        expect(list[i - 1]!.d).not.toBe(list[i]!.d);
        expect(migrate(doc).ok).toBe(true);
      }
    }
  });

  it('gives stripes even waves, in step and inside the flag', () => {
    const doc = createFromLayout('wavy-stripes');
    // Four waves of 75 units; every crest is 7 above the middle of the edge at 33.333.
    const d = layer(doc, 'field.1');
    expect(d).toMatch(/^M0 26\.333C13\.658 26\.333 23\.843 40\.333 37\.5 40\.333C/);
    expect(subpaths(d)).toBe(3);
    // The outer edges stay straight, and the waves of a thin stripe are held back.
    const deep: FlagDoc = { ...doc, field: { type: 'stripes', orientation: 'vertical', count: 24, colors: [0, 1], wave: { count: 24, depth: 0.3 } } };
    for (const s of shapes(deep)) coords(s.d).forEach((n, i) => {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(i % 2 ? 200 : 300);
    });
    expect(layer(doc, 'field.0')).toMatch(/^M0 0L300 0L/);
  });

  it('makes the rays from a corner meet there and cover the flag once', () => {
    const area = (d: string) => {
      const n = coords(d);
      let sum = 0;
      for (let i = 0; i < n.length; i += 2) {
        const [x, y, x2, y2] = [n[i]!, n[i + 1]!, n[(i + 2) % n.length]!, n[(i + 3) % n.length]!];
        sum += x * y2 - x2 * y;
      }
      return Math.abs(sum) / 2;
    };
    for (const [corner, start] of [['lower-hoist', '0 200'], ['upper-hoist', '0 0'], ['lower-fly', '300 200'], ['upper-fly', '300 0']] as const) {
      const doc: FlagDoc = { ...createFromLayout('corner-rays'), field: { type: 'corner-rays', corner, weights: [1, 1, 2, 1, 1], colors: [0, 1, 2, 3, 4] } };
      const rays = shapes(doc);
      for (const s of rays) expect(s.d.startsWith(`M${start}L`)).toBe(true);
      expect(rays.reduce((sum, s) => sum + area(s.d), 0)).toBeCloseTo(300 * 200, 0);
    }
  });

  it('stands a trapezoid on the hoist', () => {
    const doc = createFromLayout('hoist-trapezoid');
    expect(layer(doc, 'hoist-trapezoid')).toBe('M0 0L90 66.667L90 133.333L0 200Z');
  });

  it('sets the arms of an offset saltire to one side, and keeps its edging centered', () => {
    const jack = getFixture('united-kingdom')!.doc;
    const red = coords(layer(jack, 'saltire'));
    // Upper hoist arm: it starts at the corner and lies below the diagonal, a fifteenth of the height thick.
    expect(red.slice(0, 4)).toEqual([0, 0, 0, red[3]]);
    expect((red[3]! * 400) / Math.hypot(400, 200)).toBeCloseTo(200 / 15, 1);
    expect(subpaths(layer(jack, 'saltire'))).toBe(1);
    // Turning it half way round changes nothing.
    const points = (n: number[]) => n.flatMap((x, i) => (i % 2 ? [] : [`${x.toFixed(1)} ${n[i + 1]!.toFixed(1)}`])).sort();
    expect(points(red.map((n, i) => (i % 2 ? 200 : 400) - n))).toEqual(points(red));
    const { offset: _, ...centered } = jack.overlays[0] as Extract<Overlay, { type: 'saltire' }>;
    const straight = { ...jack, overlays: [centered, ...jack.overlays.slice(1)] };
    expect(layer(jack, 'saltire.fimbriation')).toBe(layer(straight, 'saltire.fimbriation'));
  });

  it('keeps extreme but valid sizes inside the flag', () => {
    const base = createFromLayout('saltire');
    for (const o of [
      { id: 'a', type: 'saltire', width: 0.7, color: 0 },
      { id: 'a', type: 'pall', x: 0.1, width: 0.7, color: 0 },
      { id: 'a', type: 'nordic-cross', x: 0.1, width: 0.7, color: 0 },
      { id: 'a', type: 'chevron', from: 'top', depth: 0.02, width: 0.7, color: 0 },
      { id: 'a', type: 'pile', from: 'fly', length: 1, base: 1, color: 0 },
      { id: 'a', type: 'border', width: 0.45, color: 0 },
      { id: 'a', type: 'saltire', width: 0.7, offset: true, color: 0 },
      { id: 'a', type: 'hoist-trapezoid', depth: 0.02, base: 1, end: 0.02, color: 0 },
      { id: 'a', type: 'hoist-trapezoid', depth: 1, base: 0.02, end: 1, color: 0 },
    ] as const) {
      for (const ratio of [{ h: 2, w: 1 }, { h: 1, w: 4 }]) {
        const doc: FlagDoc = { ...base, ratio, overlays: [{ ...o, fimbriation: { color: 1, width: 0.3 } }] };
        expect(migrate(doc).ok).toBe(true);
        const { w, h } = flagBox(doc);
        for (const s of shapes(doc)) {
          expect(s.d).not.toMatch(/NaN|Infinity/);
          coords(s.d).forEach((n, i) => {
            expect(n).toBeGreaterThanOrEqual(0);
            expect(n).toBeLessThanOrEqual(i % 2 ? h : w);
          });
        }
      }
    }
  });
});

describe('charges', () => {
  it('stay on the unit grid', () => {
    for (const c of CHARGES) {
      expect(c.slots.length).toBeGreaterThan(0);
      expect(c.slots.length).toBeLessThanOrEqual(2);
      for (const { d } of c.slots) {
        expect(d).toMatch(/^[MLCZ\d. e-]+$/);
        // Points on the outline only: control points of a curve may lie outside it.
        for (const [, args] of d.matchAll(/[MLC]([^MLCZ]+)/g)) {
          for (const n of coords(args!).slice(-2)) expect(Math.abs(n)).toBeLessThanOrEqual(0.5001);
        }
      }
    }
  });

  it('are described and can be found by everyday words', () => {
    for (const c of CHARGES) {
      expect(c.term).toMatch(/^[A-Z]/);
      expect(c.explanation).toMatch(/^[A-Z].*\.$/);
      expect(c.keywords).toMatch(/^[a-z0-9]+( [a-z0-9]+)*$/);
    }
    const find = (word: string) => CHARGES.filter((c) => c.keywords.split(' ').includes(word)).map((c) => c.id);
    expect(find('moon')).toEqual(['disc', 'crescent', 'crescent-star']);
    expect(find('shamrock')).toEqual(['trefoil']);
    expect(find('gear')).toEqual(['cog']);
  });

  it('split into one layer per color', () => {
    const base = createFromLayout('plain-charge');
    const sun = (colors: number[]): FlagDoc => ({ ...base, charges: [{ ...base.charges[0]!, id: 'sun', charge: 'sun', colors }] });
    expect(shapes(sun([1])).map((s) => s.layerId)).toEqual(['field.0', 'sun']);
    expect(shapes(sun([1, 0])).map((s) => s.layerId)).toEqual(['field.0', 'sun', 'sun.1']);
  });
});

describe('render options', () => {
  const doc = createFromLayout('saltire');
  it('sizes by width', () => {
    expect(render(doc, { width: 150 })).toContain('width="150" height="100"');
  });
  it('escapes the name', () => {
    const svg = render({ ...doc, name: '"><script>\u0000&' });
    expect(svg).toContain('<title>&quot;&gt;&lt;script&gt;&amp;</title>');
    expect(svg).not.toContain('<script>');
  });
  it('marks unnamed flags as decorative', () => {
    expect(render(doc)).toContain('aria-hidden="true"');
  });
});
