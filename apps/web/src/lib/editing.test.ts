import {
  applyVariant, createFromLayout, currentVariant, detectLayout, FIXTURES, isLight, isTwin, LAYOUTS, listParts, migrate, setHidden, setLayerColor, tinctureClashes, tincturePairs,
  type FlagDoc, type LayoutId,
} from '@vexillographer/flag-core';
import { describe, expect, it } from 'vitest';
import { dimensionsOf, setArrangement, setOffset, setStripeCount, setWavy } from './dimensions';
import {
  addCharge, ADVANCED_COUNT, ADVANCED_GROUPS, BASIC_LAYOUTS, canAddCharge, defaultEdging, LAYOUT_GROUPS, layoutColors, moveLayer, removeLayer, splitCharge, surprise, switchLayout,
} from './editing';

const [W, Y, R, G, B, K] = ['#FFFFFF', '#FCD116', '#CE1126', '#007A3D', '#0039A6', '#111111'] as const;
/** The colors beside a part, and how many of them it clashes with. */
const around = (doc: FlagDoc, id: string) => {
  const hex = new Map(listParts(doc).map((p) => [p.layerId, p.hex]));
  return {
    edges: tincturePairs(doc).filter((p) => p.includes(id)).map(([a, b]) => hex.get(a === id ? b : a)!),
    clashes: tinctureClashes(doc).filter((c) => c.layerIds.includes(id)).length,
  };
};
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
        // The colors that were there stay, though perhaps in another order.
        const kept = layoutColors(start).slice(0, to.parts.filter((p) => p.kind !== 'fimbriation').length);
        const left = layoutColors(next);
        for (const hex of kept) expect(left.splice(left.indexOf(hex), 1)).toEqual([hex]);
      }
    }
  }, 60_000);

  it('moves colors only when that sets light next to dark, and never swaps one for another', () => {
    const colors = (id: LayoutId, hexes: string[]) => layoutColors(switchLayout(createFromLayout('horizontal-triband', hexes), id));
    expect(colors('vertical-triband', [K, R, G])).toEqual([K, R, G]);
    expect(colors('vertical-triband', [W, R, B])).toEqual([R, W, B]);
    expect(colors('vertical-triband', [R, W, B])).toEqual([R, W, B]);
    expect(colors('pall', [R, Y, B])).toEqual([R, B, K, Y]);
    expect(colors('saltire', [R, B, W])).toEqual([R, B]);
  });

  it('brings the edging of a layout only where it settles the matter', () => {
    const edged = switchLayout(createFromLayout('horizontal-triband', [R, W, B]), 'hoist-triangle');
    expect(tinctureClashes(edged)).toEqual([]);
    expect(edged.overlays[0]!.fimbriation).toBeDefined();
    const bare = switchLayout(createFromLayout('horizontal-triband', [R, G, B]), 'hoist-triangle');
    expect(layoutColors(bare)).toEqual([R, G, B]);
    expect(bare.overlays[0]!.fimbriation).toBeUndefined();
  });

  it('keeps a hidden symbol when it rearranges the colors', () => {
    const { doc, id } = addCharge(createFromLayout('horizontal-triband', [W, R, B]), 'crescent');
    const next = switchLayout(setHidden(doc, id, true), 'vertical-triband');
    expect(next.charges).toMatchObject([{ charge: 'crescent', hidden: true }]);
    expect(layoutColors(next)).toEqual([R, W, B]);
  });

  it('surprises with light next to dark, and keeps the ratio and the name', () => {
    for (let i = 0; i < 100; i++) {
      const doc = surprise(createFromLayout('pall', [], { name: 'Test', ratio: { h: 1, w: 2 } }), isTwin);
      valid(doc);
      expect(doc).toMatchObject({ name: 'Test', ratio: { h: 1, w: 2 } });
      expect(tinctureClashes(doc)).toEqual([]);
      expect(isTwin(doc)).toBe(false);
    }
  });

  it('adds a symbol that contrasts with whatever is in the center', () => {
    for (const l of LAYOUTS) {
      const { doc, id } = addCharge(createFromLayout(l.id), 'star-5');
      const { clashes, edges } = around(doc, id);
      // On a mix of light and dark, the best it can do is to clash with the lesser part.
      if (new Set(edges.map(isLight)).size === 1) expect([l.id, clashes]).toEqual([l.id, 0]);
    }
    const { doc, id } = addCharge(createFromLayout('disc', [W, R]), 'mountain');
    const split = splitCharge(doc, id, true);
    expect(tinctureClashes(split).filter((c) => c.layerIds.every((x) => x.startsWith('mountain')))).toEqual([]);
  });

  it('offers an outline of the other kind', () => {
    expect(defaultEdging(createFromLayout('saltire', [B, R]), 'saltire')).toBe(W);
    expect(defaultEdging(createFromLayout('saltire', [Y, W]), 'saltire')).toBe(K);
    expect(defaultEdging(createFromLayout('hoist-triangle', [Y, R, B]), 'hoist-triangle')).toBe(Y);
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
