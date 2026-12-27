import { describe, expect, it } from 'vitest';
import { createFromLayout, LIMITS, migrate, upgrade, type FlagDoc } from '../src';

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const reason = (input: unknown): string => {
  const r = migrate(input);
  if (r.ok) throw new Error('expected a rejection');
  return r.reason;
};
const doc = (change: (d: FlagDoc) => void, from = createFromLayout('canton')): FlagDoc => {
  const d = clone(from);
  change(d);
  return d;
};

describe('migrate', () => {
  it('accepts a current document unchanged, including after a JSON round trip', () => {
    const d = createFromLayout('pall', [], { ratio: { h: 4, w: 6 }, name: 'Test' });
    expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual({ ok: true, doc: d });
  });

  it('upgrades the toy version 0', () => {
    const v0 = { v: 0, name: 'Old', ratio: [2, 3], direction: 'v', colors: ['#0000aa', '#ffffff', '#cc0000'] };
    const before = clone(v0);
    const r = migrate(v0);
    expect(r).toMatchObject({
      ok: true,
      doc: { v: 1, palette: ['#0000AA', '#FFFFFF', '#CC0000'], field: { orientation: 'vertical', colors: [0, 1, 2] } },
    });
    expect(v0).toEqual(before);
  });

  it('rejects a damaged version 0', () => {
    expect(reason({ v: 0 })).toMatch(/not valid/);
  });

  it('runs migrations in order and reports a missing step', () => {
    const chain = { 0: (d: object) => ({ ...d, a: 1, v: 1 }), 1: (d: object) => ({ ...d, b: 2, v: 2 }) };
    expect(upgrade({ v: 0 }, chain, 2)).toEqual({ ok: true, doc: { v: 2, a: 1, b: 2 } });
    expect(upgrade({ v: 0 }, { 1: chain[1] }, 2)).toMatchObject({ ok: false });
  });

  it('gives a reason for things that are not flags', () => {
    for (const x of [null, undefined, 7, 'flag', []]) expect(reason(x)).toBe('This is not a flag document.');
    expect(reason({})).toMatch(/version number/);
    expect(reason({ v: 99 })).toMatch(/newer version/);
  });
});

describe('schema rules', () => {
  it.each<[string, (d: FlagDoc) => void, RegExp]>([
    ['color outside the palette', (d) => (d.overlays[0]!.color = 9), /overlays\.0\.color.*not in the palette/],
    ['bad hex', (d) => (d.palette[0] = 'red'), /palette\.0/],
    ['fractional ratio', (d) => (d.ratio.w = 1.5), /ratio\.w/],
    ['extreme ratio', (d) => (d.ratio = { h: 1, w: 9 }), /too long/],
    ['unknown charge', (d) => (d.charges[0]!.charge = 'dragon'), /not a known charge/],
    ['duplicate id', (d) => (d.charges[0]!.id = 'canton'), /repeats the id/],
    ['reserved id', (d) => (d.charges[0]!.id = 'field'), /charges\.0\.id/],
    ['two colors on a one-color charge', (d) => (d.charges[0]!.colors = [0, 1]), /more colors/],
    ['unknown key', (d) => Object.assign(d, { script: 'x' }), /not valid/],
    ['missing region', (d) => d.overlays.push({ id: 'c', type: 'cross', width: 0.2, color: 0, region: 'nope' }), /earlier canton/],
    ['weights that do not match', (d) => (d.field = { type: 'stripes', orientation: 'vertical', count: 3, weights: [1, 2], colors: [0] }), /weight per stripe/],
    ['ray weights that do not match', (d) => (d.field = { type: 'corner-rays', corner: 'lower-hoist', weights: [1], colors: [0, 1] }), /weight per ray/],
    ['more colors than stripes', (d) => (d.field = { type: 'stripes', orientation: 'vertical', count: 2, colors: [0, 1, 2] }), /more colors than stripes/],
    [
      'too many symbols',
      (d) => {
        const c = d.charges[0]!;
        d.charges = [0, 1, 2].map((i) => ({ ...c, id: `s${i}`, arrangement: { type: 'row', count: LIMITS.chargeCount, spacing: 0.1, angle: 0 } }));
      },
      /symbols in total/,
    ],
  ])('rejects %s', (_, change, expected) => {
    expect(reason(doc(change))).toMatch(expected);
  });
});
