import { applyVariant, createFromLayout, currentVariant, detectLayout, FIXTURES, LAYOUTS, listParts, migrate, setLayerColor } from '@vexillographer/flag-core';
import { describe, expect, it } from 'vitest';
import { dimensionsOf, setArrangement, setOffset, setStripeCount, setWavy } from './dimensions';
import {
  addCharge, ADVANCED_COUNT, ADVANCED_GROUPS, BASIC_LAYOUTS, canAddCharge, LAYOUT_GROUPS, layoutColors, moveLayer, removeLayer, surprise, switchLayout,
} from './editing';

const valid = (doc: unknown) => expect(migrate(doc)).toMatchObject({ ok: true });

describe('layouts', () => {
  it('groups every layout once', () => {
    expect(LAYOUT_GROUPS.flatMap((g) => g.ids).sort()).toEqual(LAYOUTS.map((l) => l.id).sort());
    expect([...BASIC_LAYOUTS, ...ADVANCED_GROUPS.flatMap((g) => g.ids)].sort()).toEqual(LAYOUTS.map((l) => l.id).sort());
    expect([BASIC_LAYOUTS.length, ADVANCED_COUNT]).toEqual([12, 27]);
  });

  it('turns a layout into each of its variants', () => {
    for (const l of LAYOUTS) {
      for (const v of l.variants) {
        const doc = applyVariant(l.create(), v.id);
        expect(doc).toEqual(l.create(undefined, { variant: v.id }));
        expect(currentVariant(doc, l)).toBe(v.id);
      }
    }
  });

  it('keeps colors, name, ratio and added symbols between any two layouts', () => {
    for (const from of LAYOUTS) {
      const start = addCharge(from.create(undefined, { name: 'Test', ratio: { h: 1, w: 2 } }), 'crescent').doc;
      for (const to of LAYOUTS) {
        const next = switchLayout(start, to.id);
        valid(next);
        expect(next).toMatchObject({ name: 'Test', ratio: { h: 1, w: 2 } });
        expect(next.charges.some((c) => c.charge === 'crescent')).toBe(true);
        const kept = layoutColors(start).slice(0, to.parts.filter((p) => p.kind !== 'fimbriation').length);
        expect(layoutColors(next).slice(0, kept.length)).toEqual(kept);
      }
    }
  });

  it('surprises with parts in different colors', () => {
    for (let i = 0; i < 100; i++) {
      const doc = surprise(createFromLayout('pall'));
      valid(doc);
      const hexes = listParts(doc).map((p) => p.hex);
      expect(new Set(hexes).size).toBe(hexes.length);
    }
  });
});

describe('dimensions', () => {
  it('stay valid at both ends of their range, for every part of every known flag', () => {
    for (const doc of [...FIXTURES.map((f) => f.doc), ...LAYOUTS.map((l) => l.create())]) {
      for (const part of listParts(doc)) {
        for (const d of dimensionsOf(doc, part.layerId)) {
          expect(d.value).toBeGreaterThanOrEqual(d.min);
          expect(d.value).toBeLessThanOrEqual(d.max);
          valid(d.set(d.min));
          if (d.key !== 'count') valid(d.set(d.max));
        }
      }
    }
  });

  it('changes the number of stripes with and without repeating colors', () => {
    const count = (id: 'horizontal-triband' | 'stripes-canton' | 'spanish-fess', n: number) => setStripeCount(createFromLayout(id), n);
    for (const n of [2, 5, 24]) (['horizontal-triband', 'stripes-canton', 'spanish-fess'] as const).forEach((id) => valid(count(id, n)));
    expect(count('stripes-canton', 13).field.colors).toHaveLength(2);
    expect(count('horizontal-triband', 5).field.colors).toEqual([0, 1, 2, 0, 1]);
    let doc = createFromLayout('bicolor');
    for (const n of [3, 4, 5]) doc = setStripeCount(doc, n);
    expect(doc.field.colors).toEqual([0, 1, 0, 1, 0]);
  });
});

describe('wavy edges and offset arms', () => {
  it('go on and off without changing anything else', () => {
    const triband = createFromLayout('horizontal-triband');
    const wavy = setWavy(triband, true);
    valid(wavy);
    expect(detectLayout(wavy)).toBe('wavy-stripes');
    expect(setStripeCount(wavy, 5).field).toMatchObject({ count: 5, wave: { count: 4 } });
    expect(setWavy(wavy, false)).toEqual(triband);
    const saltire = createFromLayout('saltire');
    const offset = setOffset(saltire, 'saltire', true);
    valid(offset);
    expect(offset.overlays[0]).toMatchObject({ offset: true });
    expect(setOffset(offset, 'saltire', false)).toEqual(saltire);
  });

  it('changes the number of rays from a corner', () => {
    const rays = createFromLayout('corner-rays');
    const count = dimensionsOf(rays, 'field.0').find((d) => d.key === 'count')!;
    expect(count.set(7).field.colors).toEqual([0, 1, 2, 3, 4, 0, 1]);
    for (const n of [2, 12]) valid(count.set(n));
  });
});

describe('symbols and order', () => {
  it('stops at the limit', () => {
    let doc = createFromLayout('saltire');
    while (canAddCharge(doc)) doc = addCharge(doc, 'star-5').doc;
    expect(doc.charges).toHaveLength(16);
    valid(doc);
  });

  it('rearranges and keeps the total within the limit', () => {
    const { doc, id } = addCharge(createFromLayout('saltire'), 'star-5');
    for (const type of ['row', 'ring', 'arc', 'single'] as const) valid(setArrangement(doc, id, type));
  });

  it('moves and removes layers', () => {
    const pall = createFromLayout('pall');
    expect(moveLayer(pall, 'pall', 1)).toBeNull();
    expect(moveLayer(pall, 'pall', -1)!.overlays.map((o) => o.id)).toEqual(['pall', 'hoist-triangle']);
    expect(removeLayer(pall, 'pall').overlays.map((o) => o.id)).toEqual(['hoist-triangle']);
  });

  it('never strands what is drawn in a canton', () => {
    for (const { doc } of FIXTURES) {
      for (const o of doc.overlays) {
        valid(removeLayer(doc, o.id));
        for (const by of [-1, 1] as const) {
          const moved = moveLayer(doc, o.id, by);
          if (moved) valid(moved);
        }
      }
    }
    expect(setLayerColor(createFromLayout('pall'), 'nothing', '#FFFFFF')).toBeTruthy();
  });
});
