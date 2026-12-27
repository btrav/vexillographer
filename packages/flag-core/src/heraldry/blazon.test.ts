import { describe as suite, expect, it, test } from 'vitest';
import { CHARGES } from '../charges';
import { createFromLayout, LAYOUTS } from '../layouts';
import { FIXTURES } from '../fixtures';
import { migrate } from '../migrate';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { blazon, blazonText } from './blazon';
import { describe } from './describe';
import { GLOSSARY } from './glossary';

// Written out by hand-checking each line. A change here is a change in heraldry, not a snapshot to refresh.
type Golden = Record<string, [text: string, approximate: boolean]>;

/** Default document of every layout, and of every variant after the first ("layout/variant"). */
const LAYOUT_BLAZONS: Golden = {
  'horizontal-triband': ['Tierced per fess Gules, Argent and Azure.', false],
  'vertical-triband': ['Tierced per pale Azure, Or and Gules.', false],
  'bicolor': ['Per fess Argent and Gules.', false],
  'bicolor/vertical': ['Per pale Argent and Gules.', false],
  'plain-charge': ['Gules, a mullet Or.', false],
  'canton': ['Vert, on a canton Argent a mullet Gules.', false],
  'nordic-cross': ['Gules, a Nordic cross Argent.', true],
  'centered-cross': ['Argent, a cross Gules.', false],
  'saltire': ['Azure, a saltire Argent.', false],
  'hoist-triangle': ['Per fess Argent and Gules, a pile issuant from the hoist Azure fimbriated Argent.', true],
  'multi-stripe': ['Azure, on a fess Or another Vert.', false],
  'multi-stripe/vertical': ['Azure, on a pale Or another Vert.', false],
  'quartered': ['Quarterly, first and fourth Argent, second Gules and third Azure.', false],
  'diagonal': ['Per bend Murrey and Or.', true],
  'diagonal/bend-sinister': ['Per bend sinister Murrey and Or.', true],
  'bend': ['Bleu celeste, a bend Argent.', false],
  'bend/bend-sinister': ['Bleu celeste, a bend sinister Argent.', false],
  'pall': ['Tierced per pall from the hoist Sable, Gules and Azure, a pall Or.', true],
  'border': ['Gules, a bordure Or.', false],
  'spanish-fess': ['Gules, a fess Or.', true],
  'canadian-pale': ['Gules, a Canadian pale Argent.', false],
  'hoist-band': ['Per fess Or and Gules, a pale at the hoist Vert fimbriated Or.', true],
  'per-saltire': ['Per saltire Or and Vert.', false],
  'diagonal-triband': ['Per bend sinister Vert and Gules, a bend sinister Or.', false],
  'diagonal-triband/bend': ['Per bend Vert and Gules, a bend Or.', false],
  'chevron': ['Azure, a chevron issuant from the hoist Argent.', false],
  'chevron/bottom': ['Azure, a chevron Argent.', false],
  'pile': ['Vert, a pile throughout issuant from the hoist Or.', false],
  'pile/fly': ['Vert, a pile throughout issuant from the fly Or.', false],
  'lozenge': ['Purpure, a lozenge fesswise Argent.', false],
  'serrated-hoist-band': ['Per pale indented Argent and Murrey.', true],
  'checky': ['Checky Gules and Argent.', false],
  'gyronny': ['Gyronny of eight Azure and Or.', false],
  'gyronny/16': ['Gyronny of sixteen Azure and Or.', false],
  'stripes-canton': ['Vert, four bars Argent, a canton Azure fimbriated Argent.', false],
  'hoist-triangle-stripes': ['Tierced per fess Bleu celeste, Argent and Vert, a pile issuant from the hoist Azure fimbriated Argent.', true],
  'hoist-band-stripes': ['Tierced per fess Orange, Argent and Azure, a pale at the hoist Azure fimbriated Argent.', true],
  'bicolor-canton': ['Per fess Or and Vert, a canton Azure fimbriated Or.', false],
  'cross-quarters': ['Quarterly Vert and Azure, a cross Argent.', false],
  'cross-saltire': ['Vert, a saltire Sable fimbriated Argent, overall a cross Gules fimbriated Argent.', false],
  'fimbriated-triband': ['Tierced per fess Vert, Azure and Orange, fimbriated Argent.', true],
  'fimbriated-triband/vertical': ['Tierced per pale Vert, Azure and Orange, fimbriated Argent.', true],
  'hoist-trapezoid': ['Tierced per fess Orange, Argent and Bleu celeste, a trapezoid issuant from the hoist Murrey fimbriated Argent.', true],
  'corner-rays': ['Five rays issuant from the lower hoist corner, Azure, Or, Bleu celeste, Argent and Orange.', true],
  'corner-rays/upper-hoist': ['Five rays issuant from the upper hoist corner, Azure, Or, Bleu celeste, Argent and Orange.', true],
  'wavy-stripes': ['Barry wavy of six Argent and Azure.', false],
  'wavy-stripes/vertical': ['Paly wavy of six Argent and Azure.', false],
  'pile-bicolor': ['Per fess Vert and Sable, a pile throughout issuant from the hoist Or.', false],
  'pile-bicolor/fly': ['Per fess Vert and Sable, a pile throughout issuant from the fly Or.', false],
  'disc': ['Argent, a roundel Gules.', false],
  'disc/toward-hoist': ['Argent, a roundel Gules.', true],
  'saltire-per-saltire': ['Per saltire Azure and Gules, a saltire Argent.', false],
};

const FIXTURE_BLAZONS: Golden = {
  'france': ['Tierced per pale Azure, Argent and Gules.', false],
  'germany': ['Tierced per fess Sable, Gules and Or.', false],
  'italy': ['Tierced per pale Vert, Argent and Gules.', false],
  'ireland': ['Tierced per pale Vert, Argent and Orange.', true],
  'cote-divoire': ['Tierced per pale Orange, Argent and Vert.', true],
  'romania': ['Tierced per pale Azure, Or and Gules.', false],
  'chad': ['Tierced per pale Azure, Or and Gules.', false],
  'nigeria': ['Vert, a pale Argent.', false],
  'netherlands': ['Tierced per fess Gules, Argent and Azure.', false],
  'austria': ['Gules, a fess Argent.', false],
  'spain': ['Gules, a fess Or.', true],
  'thailand': ['Gules, on a fess Argent another Azure.', true],
  'indonesia': ['Per fess Gules and Argent.', false],
  'monaco': ['Per fess Gules and Argent.', false],
  'poland': ['Per fess Argent and Gules.', false],
  'ukraine': ['Per fess Azure and Or.', false],
  'japan': ['Argent, a roundel Gules.', false],
  'bangladesh': ['Vert, a roundel Gules.', true],
  'vietnam': ['Gules, a mullet Or.', false],
  'switzerland': ['Gules, a cross couped Argent.', false],
  'denmark': ['Gules, a Nordic cross Argent.', true],
  'sweden': ['Azure, a Nordic cross Or.', true],
  'finland': ['Argent, a Nordic cross Azure.', true],
  'norway': ['Gules, a Nordic cross Azure fimbriated Argent.', true],
  'iceland': ['Azure, a Nordic cross Gules fimbriated Argent.', true],
  'scotland': ['Azure, a saltire Argent.', false],
  'jamaica': ['Per saltire Vert and Sable, a saltire Or.', false],
  'czechia': ['Per fess Argent and Gules, a pile issuant from the hoist Azure.', true],
  'tanzania': ['Per bend sinister Vert and Bleu celeste, a bend sinister Sable fimbriated Or.', false],
  'trinidad-and-tobago': ['Gules, a bend Sable fimbriated Argent.', false],
  'south-africa': ['Tierced per pall from the hoist Sable, Gules and Azure, a pall Vert fimbriated Argent and toward the hoist Or.', true],
  'guyana': ['Vert, on a pile throughout issuant from the hoist Or fimbriated Argent a shorter pile Gules fimbriated Sable.', true],
  'bahrain': ['Per pale indented Argent and Gules.', true],
  'qatar': ['Per pale indented Argent and Murrey.', true],
  'panama': ['Quarterly, first Argent, a mullet Azure; second Gules; third Azure; fourth Argent, a mullet Gules.', false],
  'greece': ['Azure, four bars Argent, on a canton Azure a cross Argent.', false],
  'united-states': ['Gules, six bars Argent, on a canton Azure fifty mullets Argent, six, five, six, five, six, five, six, five and six.', false],
  'united-kingdom': ['Azure, a saltire Gules fimbriated Argent, overall a cross Gules fimbriated Argent.', true],
};

/** Symbols beyond the plain shapes, on blue, in yellow with any second color white. */
const CHARGE_BLAZONS: Golden = {
  'star-8': ['a mullet of eight points Or', false],
  'star-12': ['a mullet of twelve points Or', false],
  'crescent-star': ['a decrescent enclosing a mullet Or, the star Argent', false],
  'rising-sun': ['a demi-sun Or, the disc Argent', false],
  'maple-leaf': ['a maple leaf Or', false],
  'trefoil': ['a trefoil slipped Or', false],
  'fleur-de-lis': ['a fleur-de-lis Or', false],
  'conifer': ['a fir tree Or', false],
  'tree': ['a tree Or', true],
  'wheat-ear': ['an ear of wheat Or', false],
  'eagle': ['an eagle displayed Or', false],
  'bird': ['a bird volant Or', true],
  'fish': ['a fish naiant Or', false],
  'scallop': ['an escallop Or', false],
  'mountain': ['a mountain Or, the snowcap Argent', true],
  'waves': ['a set of three bars wavy couped Or', true],
  'ship': ['a sailboat Or', true],
  'anchor': ['an anchor Or', false],
  'tower': ['a tower Or', false],
  'crown': ['a crown Or', true],
  'key': ['a key palewise Or', true],
  'sword': ['a sword erect Or', false],
  'cog': ['a cogwheel Or', false],
  'wheel': ['a wheel of eight spokes Or', false],
  'heart': ['a heart Or', false],
};

const text = (doc: FlagDoc) => blazonText(blazon(doc));
/** A valid document from the parts that matter. */
const flag = (content: object): FlagDoc => {
  const result = migrate({ v: 1, name: '', ratio: { h: 2, w: 3 }, overlays: [], charges: [], ...content });
  if (!result.ok) throw new Error(result.reason);
  return result.doc;
};
const [W, Y, R, G, B, K] = ['#FFFFFF', '#FCD116', '#CE1126', '#007A3D', '#0039A6', '#111111'];
const plain = { type: 'plain', colors: [0] };
const symbol = (charge: string, x: number, y: number, color: number, more: object = {}) => ({
  id: `${charge}-${Math.round(x * 100)}-${Math.round(y * 100)}`, charge, x, y, size: 0.15, rotation: 0, arrangement: { type: 'single' }, colors: [color], ...more,
});

suite('wavy, edged and offset', () => {
  const stripes = (count: number, colors: number[], more: object = {}) =>
    flag({ palette: [W, B, R, G, Y], field: { type: 'stripes', orientation: 'horizontal', count, colors, wave: { count: 4, depth: 0.05 }, ...more } });

  test('says wavy wherever the edges are', () => {
    expect(text(stripes(2, [0, 1]))).toBe('Per fess wavy Argent and Azure.');
    expect(text(stripes(3, [0, 1, 2]))).toBe('Tierced per fess wavy Argent, Azure and Gules.');
    expect(text(stripes(3, [0, 1, 0]))).toBe('Argent, a fess wavy Azure.');
    expect(text(stripes(7, [0, 1]))).toBe('Argent, three bars wavy Azure.');
    for (const [n, colors] of [[2, [0, 1]], [3, [0, 1, 2]], [3, [0, 1, 0]], [7, [0, 1]]] as const) {
      expect(describe(stripes(n, [...colors]))).toMatch(/wavy/);
    }
  });

  test('names both edgings of a triband when they differ', () => {
    const doc = stripes(5, [0, 4, 1, 0, 3], { weights: [6, 1, 6, 1, 6], wave: undefined });
    expect(text(doc)).toBe('Tierced per fess Argent, Azure and Vert, fimbriated Or and Argent.');
    expect(describe(doc)).toMatch(/a thin yellow line and a thin white one between them/);
  });

  test('admits what the wording for a trapezoid, rays and offset arms leaves out', () => {
    const jack = FIXTURES.find((f) => f.id === 'united-kingdom')!.doc;
    expect(blazon(jack).gaps.join(' ')).toMatch(/one side of its diagonal/);
    expect(blazon(createFromLayout('hoist-trapezoid')).gaps.join(' ')).toMatch(/plain English/);
    expect(blazon(createFromLayout('corner-rays')).gaps.join(' ')).toMatch(/no fixed wording/);
  });
});

suite('golden blazons', () => {
  test('every layout and variant', () => {
    const actual: Golden = {};
    for (const l of LAYOUTS) {
      const add = (key: string, doc: FlagDoc) => (actual[key] = [text(doc), blazon(doc).approximate]);
      add(l.id, l.create());
      for (const v of l.variants.slice(1)) add(`${l.id}/${v.id}`, l.create([], { variant: v.id }));
    }
    expect(actual).toEqual(LAYOUT_BLAZONS);
  });

  test('every fixture', () => {
    expect(Object.fromEntries(FIXTURES.map((f) => [f.id, [text(f.doc), blazon(f.doc).approximate]]))).toEqual(FIXTURE_BLAZONS);
  });

  test('every symbol that is more than a plain shape', () => {
    const PLAIN = ['star-5', 'star-6', 'star-7', 'disc', 'ring', 'crescent', 'sun', 'cross', 'triangle', 'diamond', 'square'];
    const actual: Golden = {};
    for (const { id, slots } of CHARGES) {
      for (const rotation of [0, 17, 90, 180, 270]) {
        const doc = flag({ palette: [B, Y, W].slice(0, slots.length + 1), field: plain, charges: [symbol(id, 0.5, 0.5, 1, { colors: slots.map((_, i) => i + 1), rotation })] });
        const { gaps, segments } = blazon(doc);
        // The fallback for a symbol without wording of its own.
        expect(gaps.join(' ')).not.toMatch(/has not been checked/);
        for (const s of segments) if (s.term) expect(GLOSSARY).toHaveProperty(s.term);
        if (!rotation && !PLAIN.includes(id)) actual[id] = [text(doc).slice('Azure, '.length, -1), blazon(doc).approximate];
      }
    }
    expect(actual).toEqual(CHARGE_BLAZONS);
  });

  test.each<[string, object, string]>([
    ['a fish with its head up', { palette: [B, Y], field: plain, charges: [symbol('fish', 0.5, 0.5, 1, { rotation: 90 })] }, 'Azure, a fish hauriant Or.'],
    ['a sword pointing down', { palette: [B, Y], field: plain, charges: [symbol('sword', 0.5, 0.5, 1, { rotation: 180 })] }, 'Azure, a sword inverted Or.'],
    ['several lilies', { palette: [B, Y], field: plain, charges: [symbol('fleur-de-lis', 0.5, 0.5, 1, { arrangement: { type: 'row', count: 3, spacing: 0.3, angle: 0 } })] }, 'Azure, three fleurs-de-lis in fess Or.'],
    ['even stripes are barry', { palette: [R, W], field: { type: 'stripes', orientation: 'horizontal', count: 6, colors: [0, 1] } }, 'Barry of six Gules and Argent.'],
    ['even upright stripes are paly', { palette: [R, W], field: { type: 'stripes', orientation: 'vertical', count: 6, colors: [0, 1] } }, 'Paly of six Gules and Argent.'],
    ['a short top stripe is a chief', { palette: [R, W], field: { type: 'stripes', orientation: 'horizontal', count: 2, weights: [1, 2], colors: [0, 1] } }, 'Argent, a chief Gules.'],
    ['thin second and fourth stripes are edging', { palette: [K, W, R, G], field: { type: 'stripes', orientation: 'horizontal', count: 5, weights: [6, 1, 6, 1, 6], colors: [0, 1, 2, 1, 3] } }, 'Tierced per fess Sable, Gules and Vert, fimbriated Argent.'],
    ['a symbol on the middle stripe', { palette: [R, W], field: { type: 'stripes', orientation: 'vertical', count: 3, weights: [1, 2, 1], colors: [0, 1, 0] }, charges: [symbol('star-5', 0.5, 0.5, 0)] }, 'Gules, on a Canadian pale Argent a mullet Gules.'],
    ['a cross between symbols', { palette: [W, R], field: plain, overlays: [{ id: 'c', type: 'cross', width: 0.2, color: 1 }], charges: [symbol('cross', 0.22, 0.2, 1), symbol('cross', 0.78, 0.2, 1), symbol('cross', 0.22, 0.8, 1), symbol('cross', 0.78, 0.8, 1)] }, 'Argent, a cross Gules between four crosses couped Gules.'],
    ['a ring of stars', { palette: [B, Y], field: plain, charges: [symbol('star-5', 0.5, 0.5, 1, { arrangement: { type: 'ring', count: 12, radius: 0.33, start: 0, orient: 'upright' } })] }, 'Azure, twelve mullets in annulo Or.'],
    ['horns toward the fly', { palette: [R, W], field: plain, charges: [symbol('crescent', 0.5, 0.5, 1)] }, 'Gules, a decrescent Argent.'],
    ['horns up', { palette: [R, W], field: plain, charges: [symbol('crescent', 0.5, 0.5, 1, { rotation: -90 })] }, 'Gules, a crescent Argent.'],
    ['bars under a triangle', { palette: [B, W, R], field: { type: 'stripes', orientation: 'horizontal', count: 5, colors: [0, 1] }, overlays: [{ id: 't', type: 'hoist-triangle', depth: 0.43, base: 1, color: 2 }], charges: [symbol('star-5', 0.15, 0.5, 1)] }, 'Azure, two bars Argent, overall on a pile issuant from the hoist Gules a mullet Argent.'],
    ['frame last, though painted first', { palette: [B, W, R], field: plain, overlays: [{ id: 'b', type: 'border', width: 0.1, color: 1 }, { id: 'c', type: 'cross', width: 0.2, color: 2 }] }, 'Azure, a cross Gules, a bordure Argent.'],
  ])('%s', (_, content, expected) => expect(text(flag(content))).toBe(expected));
});

suite('gaps', () => {
  it('names what the blazon leaves out', () => {
    expect(blazon(createFromLayout('nordic-cross')).gaps[0]).toMatch(/no single term/);
    expect(blazon(createFromLayout('saltire')).gaps).toEqual([]);
    expect(blazon(createFromLayout('bicolor', [G, '#14532D'])).gaps).toEqual([
      'Two shades here share one heraldic name (Vert), because blazon ignores shade.',
    ]);
  });
  it('gives a reason whenever the blazon is approximate, and only then', () => {
    for (const { doc } of FIXTURES) {
      const b = blazon(doc);
      expect(b.gaps.length > 0).toBe(b.approximate);
    }
  });
});

suite('any two layouts combined', () => {
  it('names only real parts and defined terms, and never leaves a blank', () => {
    for (const a of LAYOUTS) {
      for (const b of LAYOUTS) {
        const under = a.create();
        const over = b.create();
        const shift = under.palette.length;
        const doc = flag({
          palette: [...under.palette, ...over.palette],
          field: under.field,
          overlays: [...under.overlays, ...over.overlays.map((o) => ({ ...o, id: `x-${o.id}`, color: o.color + shift }))],
          charges: [...under.charges, ...over.charges.map((c) => ({ ...c, id: `x-${c.id}`, colors: c.colors.map((i) => i + shift) }))],
        });
        const ids = new Set(listParts(doc).map((p) => p.layerId));
        const { segments } = blazon(doc);
        for (const s of segments) {
          expect(s.text).not.toBe('');
          if (s.term) expect(GLOSSARY).toHaveProperty(s.term);
          if (s.layerId) expect(ids).toContain(s.layerId);
        }
        for (const words of [blazonText({ segments, approximate: false, gaps: [] }), describe(doc)]) {
          expect(words).toMatch(/^[A-Z].*\.$/);
          expect(words).not.toMatch(/undefined| {2}|, ,|,\.|\(\)/);
        }
      }
    }
  });
});

suite('describe', () => {
  test.each<[string, FlagDoc, string]>([
    ['saltire', createFromLayout('saltire'), 'A white saltire (a diagonal cross) on a blue background.'],
    ['triband', createFromLayout('horizontal-triband'), 'A horizontal triband (three level stripes): red, white and blue.'],
    ['pall', createFromLayout('pall'), 'A yellow pall (a sideways Y) between red above and blue below, with a black triangle at the pole.'],
    ['canton', createFromLayout('canton'), 'A white canton (a box in the upper corner by the pole) on a green background. In the canton: a red mullet (a five-pointed star).'],
    ['orange article', createFromLayout('saltire', [B, '#F77F00']), 'An orange saltire (a diagonal cross) on a blue background.'],
  ])('%s', (_, doc, expected) => expect(describe(doc)).toBe(expected));
});
