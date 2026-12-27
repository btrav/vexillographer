import { describe, expect, it } from 'vitest';
import {
  createFromLayout, detectLayout, getFixture, getReferenceFlag, LAYOUTS, listParts, nearestSwatch, normalizePalette, PALETTE,
  render, setFimbriation, setLayerColor, shapes, uniqueLayerId, FIXTURES,
  type Field, type LayoutId,
} from '../src';

describe('layouts', () => {
  it('has all 39, with distinct ids and terms', () => {
    expect(LAYOUTS).toHaveLength(39);
    expect(new Set(LAYOUTS.map((l) => l.id)).size).toBe(39);
    expect(new Set(LAYOUTS.map((l) => l.term)).size).toBe(39);
  });

  it.each(LAYOUTS.map((l) => [l.id, l] as const))('%s', (id, l) => {
    expect(l.explanation).toMatch(/\.$/);
    expect(l.parts.length).toBeGreaterThan(0);
    for (const v of l.variants.length ? l.variants.map((x) => x.id) : [undefined]) {
      const doc = l.create([], { variant: v });
      expect(detectLayout(doc)).toBe(id);
      // The default flag has the edging that its layout asks for, which is not among the parts to color.
      const edging = `${l.edging?.overlayId}.fimbriation`;
      expect(listParts(doc).map((p) => p.layerId).filter((x) => x !== edging)).toEqual(l.parts.map((p) => p.layerId));
      expect(listParts(doc).find((p) => p.layerId === edging)?.hex).toBe(l.edging?.hex);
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

describe('layouts that differ only in what is beneath', () => {
  const detect = (id: LayoutId, field: Field) => detectLayout({ ...createFromLayout(id), field });
  const stripes = (count: number, more: object = {}): Field => ({ type: 'stripes', orientation: 'horizontal', count, colors: [0, 1], ...more });

  it.each<[LayoutId, LayoutId]>([
    ['hoist-triangle', 'hoist-triangle-stripes'], ['hoist-band', 'hoist-band-stripes'], ['bicolor-canton', 'stripes-canton'],
  ])('tells %s from %s by the number of stripes', (two, more) => {
    expect(detect(two, stripes(3))).toBe(more);
    expect(detect(more, stripes(2))).toBe(two);
  });

  it('tells crosses, saltires and piles apart by the field', () => {
    const plain: Field = { type: 'plain', colors: [0] };
    expect(detect('cross-quarters', plain)).toBe('centered-cross');
    expect(detect('saltire-per-saltire', plain)).toBe('saltire');
    expect(detect('pile-bicolor', plain)).toBe('pile');
    expect(detect('disc', plain)).toBe('disc');
  });

  it('reads thin second and fourth stripes as edging, whatever their colors', () => {
    const doc = createFromLayout('fimbriated-triband');
    expect(listParts(doc).map((p) => p.kind)).toEqual(['field', 'fimbriation', 'field', 'fimbriation', 'field']);
    expect(detectLayout(setLayerColor(doc, 'field.1', '#CE1126'))).toBe('fimbriated-triband');
    const five = { ...doc, field: { ...doc.field, weights: [4, 3, 4, 3, 4] } as Field };
    expect(detectLayout(five)).toBe('multi-stripe');
    expect(new Set(listParts(five).map((p) => p.kind))).toEqual(new Set(['field']));
  });

  it('knows the real flags they are named after', () => {
    const real: Partial<Record<LayoutId, string[]>> = {
      'hoist-triangle-stripes': ['sudan', 'jordan', 'south-sudan', 'palestine', 'bahamas', 'cuba'],
      'hoist-band-stripes': ['united-arab-emirates', 'oman'],
      'hoist-band': ['benin', 'madagascar'],
      'bicolor-canton': ['chile'],
      'cross-quarters': ['dominican-republic'],
      'cross-saltire': ['united-kingdom'],
      'fimbriated-triband': ['botswana', 'kenya', 'gambia'],
      'hoist-trapezoid': ['kuwait'],
      'corner-rays': ['seychelles', 'marshall-islands'],
      'wavy-stripes': ['kiribati'],
      'pile-bicolor': ['eritrea'],
      disc: ['japan', 'bangladesh', 'palau'],
      'saltire-per-saltire': ['jamaica', 'burundi'],
    };
    for (const [layout, ids] of Object.entries(real)) {
      for (const id of ids) expect([id, detectLayout(getReferenceFlag(id)!.doc)]).toEqual([id, layout]);
    }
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
