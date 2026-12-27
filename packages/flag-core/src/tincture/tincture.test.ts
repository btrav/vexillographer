import { describe, expect, it, test } from 'vitest';
import { setFimbriation, setHidden } from '../edit';
import { getFixture } from '../fixtures';
import { createFromLayout, detectLayout, LAYOUTS, type LayoutId } from '../layouts';
import { migrate } from '../migrate';
import { PALETTE } from '../palette';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import {
  arrangeColors, edgingColor, isLight, randomFlag, seededRandom, tinctureCheck, tinctureClashes, tincturePairs, tincturePlans,
} from '.';

const [W, Y, R, G, B, K] = ['#FFFFFF', '#FCD116', '#CE1126', '#007A3D', '#0039A6', '#111111'] as const;
const pairs = (doc: FlagDoc) => tincturePairs(doc).map((p) => [...p].sort().join(' + ')).sort();
const clashes = (doc: FlagDoc) => tinctureClashes(doc).map((c) => [...c.layerIds].sort().join(' + ')).sort();

describe('which parts touch', () => {
  it('ignores what meets only underneath another part, or at a corner', () => {
    expect(pairs(createFromLayout('cross-quarters'))).toEqual(['cross + field.0', 'cross + field.1', 'cross + field.2', 'cross + field.3']);
    expect(pairs(createFromLayout('pall'))).toEqual(['field.0 + pall', 'field.1 + pall', 'hoist-triangle + pall']);
    expect(pairs(createFromLayout('pile-bicolor'))).toEqual(['field.0 + pile', 'field.1 + pile']);
    expect(pairs(createFromLayout('quartered'))).toHaveLength(4);
  });
  it('counts a symbol against what it sits on, an edging in place of its overlay, and nothing hidden', () => {
    expect(pairs(createFromLayout('canton'))).toEqual(['canton + field.0', 'canton + star']);
    for (const width of [0.001, 0.004, 0.04]) {
      const doc = setFimbriation(createFromLayout('saltire', [B, R]), 'saltire', { hex: W, width });
      expect(pairs(doc)).toEqual(['field.0 + saltire.fimbriation', 'saltire + saltire.fimbriation']);
    }
    expect(pairs(setHidden(createFromLayout('canton'), 'canton', true))).toEqual(['field.0 + star']);
  });
});

describe('tinctureClashes', () => {
  it('finds color beside color, metal beside metal and like beside like', () => {
    expect(tinctureClashes(createFromLayout('vertical-triband', [K, R, Y]))).toEqual([
      { layerIds: ['field.0', 'field.1'], colors: [K, R], metal: false },
    ]);
    expect(tinctureClashes(createFromLayout('bicolor', [W, Y]))).toMatchObject([{ metal: true }]);
    expect(clashes(createFromLayout('saltire', [R, R]))).toEqual(['field.0 + saltire']);
    expect(clashes(createFromLayout('saltire', [B, W]))).toEqual([]);
  });
  it('knows which real flags break the rule', () => {
    expect(clashes(getFixture('germany')!.doc)).toEqual(['field.0 + field.1']);
    expect(clashes(getFixture('bangladesh')!.doc)).toEqual(['disc + field.0']);
    expect(clashes(getFixture('czechia')!.doc)).toEqual(['field.1 + hoist-triangle']);
    for (const id of ['france', 'norway', 'jamaica', 'united-kingdom', 'panama', 'japan']) expect([id, clashes(getFixture(id)!.doc)]).toEqual([id, []]);
  });
  it('lets an edging run into a part of its own color, but not into another light one', () => {
    const doc = createFromLayout('hoist-triangle', [W, R, B]);
    expect(clashes(setFimbriation(doc, 'hoist-triangle', { hex: W }))).toEqual([]);
    expect(clashes(setFimbriation(doc, 'hoist-triangle', { hex: Y }))).toEqual(['field.0 + hoist-triangle.fimbriation']);
  });
});

/** Default flags that break the rule on purpose, each with its reason. None so far. */
const EXCEPTIONS: Partial<Record<LayoutId, string>> = {};

test('every layout, in every variant, starts out with light next to dark', () => {
  for (const l of LAYOUTS) {
    for (const v of l.variants.length ? l.variants.map((x) => x.id) : [undefined]) {
      const broken = clashes(l.create([], { variant: v })).length > 0;
      expect([l.id, v, broken]).toEqual([l.id, v, l.id in EXCEPTIONS]);
    }
  }
});

describe('tincturePlans', () => {
  const NEED_EDGING: LayoutId[] = [
    'hoist-triangle', 'hoist-band', 'stripes-canton', 'hoist-triangle-stripes', 'hoist-band-stripes', 'bicolor-canton', 'hoist-trapezoid',
  ];
  it('solves every layout, with an edging only where three parts touch each other', () => {
    for (const l of LAYOUTS) {
      const plans = tincturePlans(l.create(l.parts.map((p) => p.hex)));
      expect(plans.length, l.id).toBeGreaterThan(1);
      expect(plans.every((p) => p.unavoidable.length === 0), l.id).toBe(true);
      expect([l.id, plans.every((p) => p.edged.length === 1)]).toEqual([l.id, NEED_EDGING.includes(l.id)]);
      expect([l.id, l.edging !== undefined]).toEqual([l.id, NEED_EDGING.includes(l.id)]);
      // Either kind can be the field.
      expect(new Set(plans.map((p) => p.light.get('field.0'))).size, l.id).toBe(2);
    }
  });
  it('leaves as few pairs alike as it can when no edging helps', () => {
    const doc = createFromLayout('quartered');
    const star = { id: 'star', charge: 'star-5', x: 0.5, y: 0.5, size: 0.5, rotation: 0, arrangement: { type: 'single' as const }, colors: [0] };
    const plans = tincturePlans({ ...doc, charges: [star] });
    expect(plans.length).toBeGreaterThan(0);
    for (const p of plans) expect(p.unavoidable).toHaveLength(2);
  });
});

describe('arrangeColors', () => {
  const arrange = (id: LayoutId, colors: string[]) => {
    const l = LAYOUTS.find((x) => x.id === id)!;
    const doc = arrangeColors(l.create(colors), { slots: l.parts.map((p) => p.layerId), colors, spare: [], edging: new Map() });
    return doc && listParts(doc).map((p) => p.hex);
  };
  it('moves as little as it can, and gives up rather than change a color', () => {
    expect(arrange('vertical-triband', [R, W, B])).toEqual([R, W, B]);
    expect(arrange('vertical-triband', [W, R, B])).toEqual([R, W, B]);
    expect(arrange('vertical-triband', [R, G, B])).toBeNull();
    expect(arrange('hoist-triangle', [W, R, B])).toBeNull();
    expect(arrange('quartered', [R, R, W, W])).toEqual([R, W, W, R]);
  });
});

describe('edgingColor and tinctureCheck', () => {
  it('chooses the opposite kind, and the light color already beyond', () => {
    expect(edgingColor(createFromLayout('saltire', [B, R]), ['saltire'])).toBe(W);
    expect(edgingColor(createFromLayout('saltire', [W, Y]), ['saltire'])).toBe(K);
    expect(edgingColor(createFromLayout('hoist-band', [Y, R, G]), ['hoist-band'])).toBe(Y);
  });
  const good = (doc: FlagDoc, id: string) => PALETTE.filter((s) => tinctureCheck(doc, id)(s.hex)).map((s) => s.id);
  it('marks the swatches that would keep light next to dark', () => {
    expect(good(createFromLayout('saltire', [B, R]), 'saltire')).toEqual(['white', 'yellow']);
    expect(good(createFromLayout('saltire', [W, Y]), 'saltire')).toHaveLength(10);
    // Between light and dark nothing works, and a part that touches nothing has nothing to keep.
    expect(good(createFromLayout('hoist-triangle', [W, R, B]), 'hoist-triangle')).toEqual([]);
    expect(good({ ...createFromLayout('disc'), charges: [] }, 'field.0')).toEqual([]);
  });
});

describe('randomFlag', () => {
  /** Seeds per layout; each variant gets its turn. 39 layouts make 3,900 flags. */
  const SEEDS = 100;
  const flags = LAYOUTS.flatMap((l, n) => Array.from({ length: SEEDS }, (_, i) => ({ id: l.id, doc: randomFlag(seededRandom(n * SEEDS + i), { layout: l.id }) })));

  it('never sets light beside light or dark beside dark, in any layout', () => {
    for (const { id, doc } of flags) {
      expect([id, clashes(doc)]).toEqual([id, []]);
      expect(detectLayout(doc)).toBe(id);
      expect(migrate(doc).ok).toBe(true);
    }
  }, 60_000);
  it('holds at the ends of the range of ratios too', () => {
    for (const ratio of [{ h: 2, w: 1 }, { h: 1, w: 1 }, { h: 1, w: 4 }]) {
      LAYOUTS.forEach((l, i) => {
        for (let k = 0; k < 4; k++) expect([l.id, clashes(randomFlag(seededRandom(i * 4 + k), { layout: l.id, ratio }))]).toEqual([l.id, []]);
      });
    }
  }, 60_000);
  it('gives the same flag for the same seed', () => {
    expect(randomFlag(seededRandom(7))).toEqual(randomFlag(seededRandom(7)));
    expect(randomFlag(seededRandom(7))).not.toEqual(randomFlag(seededRandom(8)));
  });
  it('varies: two to four colors, both metals, either kind for the field', () => {
    const any = Array.from({ length: 2000 }, (_, i) => randomFlag(seededRandom(i)));
    const palettes = any.map((d) => [...d.palette].sort());
    for (const p of palettes) expect(p.length >= 2 && p.length <= 4).toBe(true);
    expect(new Set(palettes.map((p) => p.length))).toEqual(new Set([2, 3, 4]));
    expect(new Set(palettes.map(String)).size).toBeGreaterThan(150);
    expect(new Set(any.map((d) => detectLayout(d))).size).toBe(39);
    const share = (test: (d: FlagDoc) => boolean) => any.filter(test).length / any.length;
    expect(share((d) => d.palette.includes(W))).toBeGreaterThan(0.4);
    expect(share((d) => d.palette.includes(Y))).toBeGreaterThan(0.4);
    const lightField = share((d) => isLight(d.palette[d.field.colors[0]!]!));
    expect(lightField).toBeGreaterThan(0.3);
    expect(lightField).toBeLessThan(0.7);
    for (const s of PALETTE) expect(share((d) => d.palette.includes(s.hex)), s.id).toBeGreaterThan(0.03);
  }, 60_000);
});
