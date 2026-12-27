import { describe, expect, it, test } from 'vitest';
import { setFimbriation } from '../edit';
import { FIXTURES, getFixture } from '../fixtures';
import { createFromLayout, LAYOUTS } from '../layouts';
import { migrate } from '../migrate';
import { PALETTE } from '../palette';
import { contrast } from './contrast';
import { GLOSSARY, NEEDS_CITATION } from './glossary';
import { tinctureOf } from './tinctures';
import { tips } from './tips';

const [W, Y, R, G, B, K] = ['#FFFFFF', '#FCD116', '#CE1126', '#007A3D', '#0039A6', '#111111'] as const;
const kinds = (doc: Parameters<typeof contrast>[0]) => contrast(doc).map((f) => f.kind);
const ids = (doc: Parameters<typeof tips>[0]) => tips(doc).map((t) => t.id);

describe('tinctureOf', () => {
  it('agrees with every swatch', () => {
    for (const s of PALETTE) expect(tinctureOf(s.hex)).toMatchObject({ tincture: s.tincture, metal: s.metal, light: s.light, swatchId: s.id });
    expect(PALETTE.filter((s) => s.light).map((s) => s.id)).toEqual(['white', 'yellow', 'light-blue']);
  });
  test.each([
    ['#C0C0C0', 'Argent', 'light gray', true],
    ['#808080', 'Sable', 'gray', true],
    ['#444444', 'Sable', 'dark gray', true],
    ['#FFC0CB', 'Gules', 'pink', true],
    ['#8B4513', 'Tenné', 'brown', true],
    ['#8A1538', 'Murrey', 'maroon', true],
    ['#00FFFF', 'Bleu celeste', 'light blue', false],
    ['#AA151B', 'Gules', 'red', false],
    ['#F4F5F0', 'Argent', 'white', false],
  ])('%s is nearest to %s', (hex, tincture, colorName, approximate) => {
    expect(tinctureOf(hex)).toMatchObject({ tincture, colorName, approximate });
  });
  test.each([
    // Sky and celeste blues are light, down to about 3 to 1 against white. Orange is dark until it is nearly white.
    ['#6CACE4', true], ['#75AADB', true], ['#87CEEB', true], ['#00A1DE', true], ['#1E90FF', true], ['#4B92DB', false], ['#4682B4', false], ['#4169E1', false], ['#F77F00', false], ['#FF9933', false], ['#C9E4F7', true], ['#00FFFF', true],
    ['#FFC0CB', true], ['#FF69B4', false], ['#C0C0C0', true], ['#808080', false], ['#F4F5F0', true], ['#D4AF37', true], ['#FFBF00', true],
    ['#808000', false], ['#8B4513', false], ['#228B22', false], ['#98FF98', true], ['#7F00FF', false], ['#E6E6FA', true],
  ])('sorts %s as light: %s', (hex, light) => expect(tinctureOf(hex).light).toBe(light));
  it('leaves light blue out of the metals', () => {
    expect(tinctureOf('#6CACE4')).toMatchObject({ light: true, metal: false });
    expect(tinctureOf('#808000')).toMatchObject({ light: false, metal: false });
  });
  it('explains orange', () => expect(tinctureOf('#FF883E').note).toMatch(/no classic heraldic name/));
});

describe('contrast', () => {
  it('ignores the rule for stripes side by side', () => {
    expect(contrast(createFromLayout('vertical-triband', [B, R, K]))).toEqual([]);
    expect(kinds(createFromLayout('bicolor', [R, G]))).toEqual(['close-neighbors']);
    expect(kinds(createFromLayout('horizontal-triband', [R, R, W]))).toEqual(['merged-neighbors']);
  });
  it('checks a shape against its field', () => {
    expect(contrast(createFromLayout('saltire', [B, R]))).toMatchObject([
      { kind: 'tincture-rule', light: false, layerIds: ['saltire', 'field.0'], message: 'Red on blue can be hard to tell apart from far away.' },
    ]);
    expect(contrast(createFromLayout('saltire', [W, Y]))).toMatchObject([{ kind: 'tincture-rule', light: true }]);
    expect(contrast(createFromLayout('saltire', [B, W]))).toEqual([]);
  });
  it('checks a symbol against what is directly under it, not the field', () => {
    expect(contrast(createFromLayout('canton', [G, W, R]))).toEqual([]);
    expect(contrast(createFromLayout('canton', [W, R, G]))).toMatchObject([{ layerIds: ['star', 'canton'], kind: 'tincture-rule' }]);
  });
  it('exempts a shape on a mix of light and dark', () => {
    expect(contrast(createFromLayout('hoist-triangle', [W, R, B]))).toEqual([]);
    expect(contrast(createFromLayout('stripes-canton'))).toEqual([]);
  });
  it('sees a shape that vanishes', () => {
    expect(contrast(createFromLayout('nordic-cross', [R, R]))).toMatchObject([
      { kind: 'invisible', message: 'The Nordic cross is the same color as what it sits on, so it cannot be seen.' },
    ]);
  });
  it('is satisfied by an outline of the opposite kind, however thin', () => {
    const doc = createFromLayout('saltire', [B, R]);
    expect(contrast(setFimbriation(doc, 'saltire', { hex: W }))).toEqual([]);
    expect(contrast(setFimbriation(doc, 'saltire', { hex: W, width: 0.004 }))).toEqual([]);
    expect(kinds(setFimbriation(doc, 'saltire', { hex: G }))).toContain('tincture-rule');
  });
  it('reports an outline that does not show', () => {
    const doc = createFromLayout('saltire', [W, R]);
    expect(kinds(setFimbriation(doc, 'saltire', { hex: W }))).toEqual(['edging']);
    expect(kinds(setFimbriation(doc, 'saltire', { hex: Y }))).toEqual(['edging']);
  });
  it('finds a real rule-breaker, and nothing in flags that keep the rule', () => {
    expect(FIXTURES.filter((f) => contrast(f.doc).length).map((f) => f.id)).toEqual(['bangladesh']);
  });
  it('has fixes that work and give valid documents, for every layout in clashing colors', () => {
    for (const l of LAYOUTS) {
      for (const palette of [[R, B, G, K], [W, Y, W, Y], [R, R, R, R], [Y, Y, Y, Y]]) {
        for (const f of contrast(l.create(palette))) {
          if (!f.fix) continue;
          const fixed = f.fix.apply(l.create(palette));
          expect(migrate(fixed).ok).toBe(true);
          const owner = (id: string) => id.replace('.fimbriation', '');
          const shape = f.layerIds[0]!;
          const left = contrast(fixed).filter((x) => x.layerIds[0] === shape || (x.kind === 'edging' && owner(x.layerIds[0]!) === shape));
          expect(left, `${l.id} ${palette}`).toEqual([]);
        }
      }
    }
  });
});

describe('tips', () => {
  it('says so when there is nothing to report', () => {
    expect(tips(createFromLayout('saltire'))).toEqual([
      { id: 'nothing', observation: 'Nothing to report. The colors are few and easy to tell apart.', reason: '' },
    ]);
  });
  it('offers one fix for one kind of clash', () => {
    const doc = createFromLayout('pall', [R, B, K, G]);
    const [tip] = tips(doc);
    expect(tip).toMatchObject({ id: 'dark-on-dark', fix: { label: 'Add fimbriation (a white outline)' } });
    expect(ids(tip!.fix!.apply(doc))).not.toContain('dark-on-dark');
  });
  it('names both parts, in plain words before the heraldic term, and cites a flag that breaks the rule', () => {
    const [tip] = tips(createFromLayout('saltire', [B, R]));
    expect(tip!.observation).toBe('The saltire (red) sits on the field (blue): dark beside dark.');
    expect(tip!.reason).toMatch(/^Light next to dark .* rule of tincture/);
    expect(tip!.exception).toMatch(/Albania/);
    expect(tips(createFromLayout('saltire', [W, Y]))[0]).toMatchObject({ id: 'light-on-light', observation: 'The saltire (yellow) sits on the field (white): light beside light.' });
  });
  it('speaks up for parts side by side, and edges the one that can be', () => {
    expect(tips(createFromLayout('vertical-triband', [K, R, Y]))[0]).toMatchObject({
      id: 'dark-beside-dark', observation: 'The hoist stripe (black) touches the middle stripe (red): dark beside dark.',
    });
    expect(tips(createFromLayout('vertical-triband', [K, R, Y]))[0]).not.toHaveProperty('fix');
    expect(ids(createFromLayout('bicolor', [W, Y]))).toEqual(['close-neighbors']);
    for (const [colors, light] of [[[W, R, B], 'white'], [[Y, R, B], 'yellow']] as const) {
      const doc = createFromLayout('hoist-triangle', colors);
      const [tip] = tips(doc);
      expect(tip!.fix!.label).toBe(`Add fimbriation (a ${light} outline)`);
      expect(ids(tip!.fix!.apply(doc))).toEqual(['nothing']);
    }
  });
  it('counts light blue as light, says that heralds do not, and cites a flag that fits', () => {
    const S = '#74ACDF';
    const tip = (id: Parameters<typeof createFromLayout>[0], colors: string[]) => tips(createFromLayout(id, colors))[0]!;
    expect(tip('horizontal-triband', [S, W, S])).toMatchObject({
      id: 'light-beside-light',
      observation: 'The top stripe (light blue) touches the middle stripe (white) and the middle stripe (white) touches the bottom stripe (light blue): light beside light.',
      reason: 'Light next to dark is easier to see from far away. Heralds count light blue as a color and would let this pass. From a distance it is light.',
      exception: 'Argentina puts light blue beside white, and it works.',
    });
    expect(tip('horizontal-triband', [S, Y, G]).exception).toMatch(/^Rwanda/);
    expect(tip('disc', [S, Y])).toMatchObject({ id: 'light-on-light', exception: 'Palau puts a yellow disc on light blue, and it works.' });
    expect(tip('plain-charge', [S, W]).exception).toMatch(/^Micronesia/);
    expect(tip('disc', [W, Y]).exception).toMatch(/Jerusalem/);
    expect(ids(createFromLayout('horizontal-triband', [S, B, S]))).toEqual(['nothing']);
  });
  it('merges repeats', () => {
    for (const l of LAYOUTS) {
      const found = ids(l.create([R, B, G, K]));
      expect(new Set(found).size).toBe(found.length);
    }
  });
  it('counts colors and symbols, and spots tiny details', () => {
    expect(tips(getFixture('south-africa')!.doc)).toMatchObject([{ id: 'color-count', observation: 'This flag uses six colors.' }]);
    expect(ids(getFixture('united-states')!.doc)).toEqual(['dark-beside-dark', 'charge-count', 'thumbnail']);
  });
  it('does not call its own outline too thin', () => {
    const doc = createFromLayout('saltire', [B, R]);
    expect(ids(tips(doc)[0]!.fix!.apply(doc))).toEqual(['nothing']);
  });
});

describe('glossary', () => {
  it('covers every layout', () => {
    expect(LAYOUTS.filter((l) => !(l.id in GLOSSARY)).map((l) => l.id)).toEqual([]);
  });
  it('gives each term one sentence, and never says "documented" without a source', () => {
    for (const g of Object.values(GLOSSARY)) {
      expect(g.definition).toMatch(/^[A-Z][^.]*\.$/);
      if (g.evidence === 'documented') expect(g.source).not.toBe(NEEDS_CITATION);
    }
  });
});
