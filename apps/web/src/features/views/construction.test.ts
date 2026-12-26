import {
  constructionSheet, constructionSvg, createFromLayout, exportConstructionSvg, FIXTURES, getFixture, LAYOUTS,
  type ConstructionSheet, type FlagDoc,
} from '@flag-maker/flag-core';
import { describe, expect, it } from 'vitest';

const spans = (points: number[]) => points.slice(1).map((p, i) => p - points[i]!);
const fixture = (id: string) => getFixture(id)!.doc;
const everything: Array<[string, FlagDoc]> = [
  ...FIXTURES.map((f): [string, FlagDoc] => [f.id, f.doc]),
  ...LAYOUTS.map((l): [string, FlagDoc] => [l.id, l.create()]),
  [
    '24 stripes beside a serrated band',
    {
      ...createFromLayout('serrated-hoist-band'),
      field: { type: 'stripes', orientation: 'vertical', count: 24, weights: Array.from({ length: 24 }, (_, i) => 1 + (i % 5) * 7), colors: [0, 1] },
    },
  ],
];

const labels = (s: ConstructionSheet) => [...s.xLabels, ...s.yLabels, s.totals.x, s.totals.y].filter((l) => l !== undefined);

describe('constructionSheet', () => {
  it('measures a 2:3 vertical triband as 1, 1, 1 by 2', () => {
    const sheet = constructionSheet(createFromLayout('vertical-triband'));
    expect(sheet.xs).toEqual([0, 1, 2, 3]);
    expect(sheet.ys).toEqual([0, 2]);
    expect(sheet.xLabels.map((l) => l.text)).toEqual(['1', '1', '1']);
    expect(sheet.yLabels.map((l) => l.text)).toEqual(['2']);
    expect(sheet.unit).toBe(100);
    expect(sheet.exact).toBe(true);
  });

  it('finds the official units of Nordic crosses', () => {
    expect(spans(constructionSheet(fixture('denmark')).xs)).toEqual([12, 4, 21]);
    expect(spans(constructionSheet(fixture('denmark')).ys)).toEqual([12, 4, 12]);
    expect(spans(constructionSheet(fixture('norway')).xs)).toEqual([6, 1, 2, 1, 12]);
    expect(spans(constructionSheet(fixture('norway')).ys)).toEqual([6, 1, 2, 1, 6]);
  });

  it('keeps weights, cantons and charges in whole units', () => {
    expect(spans(constructionSheet(fixture('thailand')).ys)).toEqual([1, 1, 2, 1, 1]);
    expect(constructionSheet(fixture('panama')).exact).toBe(true);
    const japan = constructionSheet(fixture('japan'));
    expect(spans(japan.xs)).toEqual([9, 12, 9]);
    expect(spans(japan.ys)).toEqual([4, 12, 4]);
    expect(japan.notes).toEqual(['Roundel: 12 across.']);
  });

  it('keeps what it can whole when a slanted part cannot be', () => {
    const sheet = constructionSheet(fixture('south-africa'));
    expect(sheet.exact).toBe(false);
    for (const y of [0, 20, 24, 36, 40, 60]) expect(sheet.ys).toContain(y);
    expect(sheet.notes).toContain('Pall: arms 12 thick.');
  });

  it('uses readable decimals when no whole unit exists', () => {
    const sheet = constructionSheet({ ...createFromLayout('vertical-triband'), ratio: { h: 997, w: 1000 } });
    expect(sheet.ys.at(-1)).toBeGreaterThanOrEqual(10);
    for (const l of labels(sheet)) expect(l.text).toMatch(/^\d+(\.\d{1,2})?$/);
  });

  it.each(everything)('%s: breakpoints rise, labels never overlap, and nothing leaves the sheet', (_, doc) => {
    for (const fontSize of [8, 10, 16, 22]) {
      const sheet = constructionSheet(doc, { fontSize });
      for (const points of [sheet.xs, sheet.ys]) expect(spans(points).every((s) => s > 0)).toBe(true);
      expect((sheet.ys.at(-1)! * sheet.unit)).toBeCloseTo(200, 6);
      const all = labels(sheet);
      all.forEach((a, i) => {
        expect(Number(a.text.split(' ').at(-1))).toBeGreaterThan(0);
        expect(a.box.x).toBeGreaterThanOrEqual(sheet.bounds.x);
        expect(a.box.x + a.box.w).toBeLessThanOrEqual(sheet.bounds.x + sheet.bounds.w);
        expect(a.box.y).toBeGreaterThanOrEqual(sheet.bounds.y);
        expect(a.box.y + a.box.h).toBeLessThanOrEqual(sheet.bounds.y + sheet.bounds.h);
        for (const b of all.slice(i + 1)) {
          const apart =
            a.box.x + a.box.w <= b.box.x || b.box.x + b.box.w <= a.box.x || a.box.y + a.box.h <= b.box.y || b.box.y + b.box.h <= a.box.y;
          expect(apart, `"${a.text}" and "${b.text}" at size ${fontSize}`).toBe(true);
        }
      });
    }
  });

  it('exports a standalone sheet with every color named, and escapes the flag name', () => {
    const svg = exportConstructionSvg({ ...fixture('norway'), name: 'Fish & <Chips>' });
    for (const hex of fixture('norway').palette) expect(svg).toContain(hex);
    expect(svg).toContain('Nordic cross fimbriation');
    expect(svg).toContain('Measured in flag units');
    expect(svg).toContain('Fish &amp; &lt;Chips&gt;');
    expect(constructionSvg({ ...fixture('norway'), name: '"><script>' })).not.toContain('<script>');
  });
});
