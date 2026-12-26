import {
  createFromLayout, detectLayout, FIXTURES, getFixture, hexToOklab, LAYOUTS, listParts, mashup, migrate, render, touchingParts, type FlagDoc,
} from '@flag-maker/flag-core';
import { describe, expect, it } from 'vitest';
import { mashupStatus } from './mashupStatus';

const fixture = (id: string) => getFixture(id)!.doc;
const pairs = (doc: FlagDoc) => touchingParts(doc).map((p) => p.sort().join(' + ')).sort();
const distance = (a: string, b: string) => {
  const [p, q] = [hexToOklab(a), hexToOklab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

describe('touchingParts', () => {
  it('pairs neighboring stripes only', () => {
    expect(pairs(fixture('france'))).toEqual(['field.0 + field.1', 'field.1 + field.2']);
  });
  it('separates a cross from the field when it has edging', () => {
    expect(pairs(fixture('norway'))).toEqual(['field.0 + nordic-cross.fimbriation', 'nordic-cross + nordic-cross.fimbriation']);
  });
  it('ties a charge to the quarter it sits on', () => {
    const panama = pairs(fixture('panama'));
    expect(panama).toContain('field.0 + star');
    expect(panama).toContain('field.3 + star-2');
    expect(panama.filter((p) => p.includes('star'))).toHaveLength(2);
    expect(panama).not.toContain('field.0 + field.3');
  });
  it('sees that a canton hides the stripes from its stars, but itself meets them', () => {
    const us = pairs(fixture('united-states'));
    expect(us).toContain('canton + field.0');
    expect(us).toContain('canton + field.1');
    expect(us).toContain('canton + stars-1');
    expect(us.some((p) => p.includes('field') && p.includes('stars'))).toBe(false);
  });
});

describe('mashup', () => {
  const layouts = [...FIXTURES.map((f) => f.doc), ...LAYOUTS.map((l) => l.create())];

  it('never gives two touching parts one color, for any pair of flags', () => {
    for (const layout of layouts) {
      const touching = touchingParts(layout);
      for (const colors of layouts) {
        const doc = mashup(layout, colors);
        const hex = new Map(listParts(doc).map((p) => [p.layerId, p.hex]));
        for (const [a, b] of touching) {
          expect(distance(hex.get(a)!, hex.get(b)!), `${layout.name} in ${colors.name}: ${a}, ${b}`).toBeGreaterThan(0.07);
        }
        const checked = migrate(doc);
        expect(checked.ok, checked.ok ? '' : checked.reason).toBe(true);
      }
    }
  });

  it('keeps the layout and ratio, and borrows the colors in order', () => {
    const doc = mashup(fixture('france'), fixture('germany'));
    expect(detectLayout(doc)).toBe('vertical-triband');
    expect(doc.ratio).toEqual({ h: 2, w: 3 });
    expect(listParts(doc).map((p) => p.hex)).toEqual(['#000000', '#DD0000', '#FFCC00']);
    expect(doc.name).toBe('');
  });

  it('keeps matching parts matching', () => {
    const [a, b, c] = listParts(mashup(fixture('nigeria'), fixture('ukraine'))).map((p) => p.hex);
    const nigeria = [a, b, c].filter(Boolean);
    expect(new Set(nigeria).size).toBe(2);
    const stars = listParts(mashup(fixture('united-states'), fixture('jamaica'))).filter((p) => p.layerId.startsWith('stars'));
    expect(new Set(stars.map((p) => p.hex)).size).toBe(1);
  });

  it('fills the parts a two-color flag cannot, and leaves its inputs alone', () => {
    const before = JSON.stringify([fixture('south-africa'), fixture('japan')]);
    const doc = mashup(fixture('south-africa'), fixture('japan'));
    expect(doc.palette.length).toBeGreaterThan(2);
    expect(doc.palette).toEqual(expect.arrayContaining(fixture('japan').palette));
    expect(JSON.stringify([fixture('south-africa'), fixture('japan')])).toBe(before);
    expect(render(doc)).toContain('<svg');
  });

  it('copes with a source of a single color', () => {
    const plain: FlagDoc = { ...createFromLayout('plain-charge'), palette: ['#7F7F7F'], field: { type: 'plain', colors: [0] }, charges: [] };
    expect(new Set(listParts(mashup(createFromLayout('pall'), plain)).map((p) => p.hex)).size).toBeGreaterThan(1);
  });
});

describe('mashupStatus', () => {
  it('names the source, with the dry line only in the dry voice', () => {
    expect(mashupStatus({ colorsFrom: 'Chad' }, true)).toBe('Colors borrowed from Chad. They still have theirs.');
    expect(mashupStatus({ colorsFrom: 'Chad' }, false)).toBe('Colors borrowed from Chad.');
    expect(mashupStatus({ layoutFrom: 'Chad' }, true)).toBe('Layout borrowed from Chad. They still have theirs.');
    expect(mashupStatus({ layoutFrom: 'Chad', colorsFrom: 'Peru' }, false)).toBe('Layout borrowed from Chad. Colors borrowed from Peru.');
  });
});
