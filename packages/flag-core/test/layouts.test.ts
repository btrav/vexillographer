import { describe, expect, it } from 'vitest';
import {
  createFromLayout, detectLayout, getFixture, LAYOUTS, listParts, nearestSwatch, normalizePalette, PALETTE,
  render, setFimbriation, setLayerColor, shapes, uniqueLayerId, FIXTURES,
} from '../src';

describe('layouts', () => {
  it('has all 27, with distinct ids and terms', () => {
    expect(LAYOUTS).toHaveLength(27);
    expect(new Set(LAYOUTS.map((l) => l.id)).size).toBe(27);
    expect(new Set(LAYOUTS.map((l) => l.term)).size).toBe(27);
  });

  it.each(LAYOUTS.map((l) => [l.id, l] as const))('%s', (id, l) => {
    expect(l.explanation).toMatch(/\.$/);
    expect(l.parts.length).toBeGreaterThan(0);
    for (const v of l.variants.length ? l.variants.map((x) => x.id) : [undefined]) {
      const doc = l.create([], { variant: v });
      expect(detectLayout(doc)).toBe(id);
      expect(listParts(doc).map((p) => p.layerId)).toEqual(l.parts.map((p) => p.layerId));
    }
    // Each part takes the color at its own position.
    const colors = l.parts.map((_, i) => `#0000${(16 + i).toString(16).toUpperCase()}`);
    expect(listParts(l.create(colors)).map((p) => p.hex)).toEqual(colors);
  });

  it('keeps default colors for parts that are not given one', () => {
    const doc = createFromLayout('vertical-triband', ['#010203', 'nonsense']);
    expect(listParts(doc).map((p) => p.hex)).toEqual(['#010203', '#FCD116', '#CE1126']);
  });
});

describe('parts', () => {
  it('match the shapes of every fixture, with distinct names', () => {
    for (const f of FIXTURES) {
      const parts = listParts(f.doc);
      expect(parts.map((p) => [p.layerId, p.hex])).toEqual(shapes(f.doc).map((s) => [s.layerId, s.fill]));
      expect(new Set(parts.map((p) => p.term)).size).toBe(parts.length);
    }
  });
});

describe('editing', () => {
  it('recolors one part without touching others of the same color', () => {
    const austria = getFixture('austria')!.doc;
    const next = setLayerColor(austria, 'field.0', '#0039a6');
    expect(listParts(next).map((p) => p.hex)).toEqual(['#0039A6', '#FFFFFF', '#C8102E']);
    expect(austria.palette).toEqual(['#C8102E', '#FFFFFF']);
  });

  it('drops colors that are no longer used', () => {
    const next = setLayerColor(createFromLayout('saltire'), 'saltire', '#0039A6');
    expect(next.palette).toEqual(['#0039A6']);
  });

  it('returns the same document when nothing changes', () => {
    const doc = createFromLayout('saltire');
    expect(setLayerColor(doc, 'nope', '#000000')).toBe(doc);
    expect(setLayerColor(doc, 'saltire', '#ffffff')).toBe(doc);
    expect(setFimbriation(doc, 'nope', null)).toBe(doc);
  });

  it('adds, keeps the width of, and removes fimbriation', () => {
    const doc = createFromLayout('saltire');
    const edged = setFimbriation(doc, 'saltire', { hex: '#111111', width: 0.1 });
    expect(setFimbriation(edged, 'saltire', { hex: '#222222' }).overlays[0]!.fimbriation!.width).toBe(0.1);
    expect(setFimbriation(edged, 'saltire', null)).toEqual(doc);
  });

  it('normalizing the palette does not change the drawing', () => {
    for (const f of FIXTURES) expect(render(normalizePalette(f.doc))).toBe(render(f.doc));
  });

  it('makes unique ids', () => {
    const doc = getFixture('panama')!.doc;
    expect(uniqueLayerId(doc, 'star')).toBe('star-3');
    expect(uniqueLayerId(doc, 'disc')).toBe('disc');
  });
});

describe('palette', () => {
  it('has 12 swatches and finds each one from its own color', () => {
    expect(PALETTE).toHaveLength(12);
    for (const s of PALETTE) expect(nearestSwatch(s.hex)).toBe(s);
  });
  it('infers a tincture for free colors', () => {
    expect(nearestSwatch('#FFCC00').tincture).toBe('Or');
    expect(nearestSwatch('#DD0000').tincture).toBe('Gules');
    expect(nearestSwatch('#F4F5F0').tincture).toBe('Argent');
  });
});
