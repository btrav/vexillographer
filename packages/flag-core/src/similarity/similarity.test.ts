import { describe, expect, it } from 'vitest';
import { setFimbriation, setLayerColor } from '../edit';
import { createFromLayout, LAYOUTS, type LayoutId } from '../layouts';
import { FLAG_HEIGHT, flagBox } from '../geometry';
import { DUPLICATE_DESIGNS, getReferenceFlag, REFERENCE_FLAGS, SUBNATIONAL_FLAGS, type ReferenceKind } from '../reference';
import type { FlagDoc } from '../schema';
import { gridDistance, sample, signature, turned } from './raster';
import { findRelatives, groupRelatives, nameInFull, nameSeveral, prepareReference, verdict } from './index';

// Everything below runs against the whole set, which is what the default filter compares with.
prepareReference(Infinity, SUBNATIONAL_FLAGS);
const NATIONS: readonly ReferenceKind[] = ['national', 'territory'];

const ref = (id: string) => getReferenceFlag(id)!.doc;
const top = (doc: FlagDoc, limit = 6) => findRelatives(doc, { limit });
const ids = (doc: FlagDoc, limit?: number) => top(doc, limit).map((r) => r.id);
const find = (doc: FlagDoc, id: string) => top(doc, 1000).find((r) => r.id === id);
/** Palette colors a user would pick, so never the exact shades of the reference. */
const P = { white: '#FFFFFF', yellow: '#FCD116', orange: '#F77F00', red: '#CE1126', green: '#007A3D', blue: '#0039A6', navy: '#0B1F4B', black: '#111111', purple: '#6B2C91' };

describe('raster', () => {
  it('samples curves and holes with the nonzero rule', () => {
    const doc = { ...createFromLayout('plain-charge', [P.white, P.red]), charges: [
      { id: 'ring', charge: 'ring', x: 0.5, y: 0.5, size: 1, rotation: 0, arrangement: { type: 'single' as const }, colors: [1] },
    ] };
    const area = signature(doc).area;
    const expected = (Math.PI * (0.5 ** 2 - 0.36 ** 2)) / (flagBox(doc).w / FLAG_HEIGHT);
    expect([...area.values()].at(-1)).toBeCloseTo(expected, 1.5);
  });

  it('paints later shapes over earlier ones', () => {
    expect([...sample(['M0 0L4 0L4 4L0 4Z', 'M0 0L2 0L2 4L0 4Z'], 4, 4, 4, 2)]).toEqual([1, 1, 0, 0, 1, 1, 0, 0]);
  });

  it('turns the grid', () => {
    const [ireland, ivory] = [signature(ref('ireland')).grid, signature(ref('cote-divoire')).grid];
    expect(gridDistance(turned(ireland, 'mirrored'), ivory)).toBeLessThan(0.05);
    expect(gridDistance(ireland, ivory)).toBeGreaterThan(0.1);
    expect(turned(turned(ireland, 'flipped'), 'flipped')).toEqual(ireland);
  });
});

describe('launch-blocking matches', () => {
  it('a Chad-colored design returns Romania and Chad as the top two', () => {
    for (const blue of [P.blue, P.navy, '#002664']) {
      const doc = createFromLayout('vertical-triband', [blue, P.yellow, P.red]);
      expect(ids(doc, 2).sort()).toEqual(['chad', 'romania']);
      expect(top(doc, 2).map((r) => r.band)).toEqual(['Twin', 'Twin']);
      expect(verdict(doc)).toMatchObject({ fact: 'Very close to Romania and Chad.', dryLine: 'They have already discussed this.' });
    }
  });

  it('Indonesia and Monaco find each other', () => {
    expect(ids(ref('indonesia'), 2)).toEqual(['indonesia', 'monaco']);
    expect(ids(ref('monaco'), 2)).toEqual(['monaco', 'indonesia']);
    expect(find(ref('indonesia'), 'monaco')!.band).toBe('Twin');
    expect(find(ref('indonesia'), 'poland')).toMatchObject({ band: 'Close cousin', reasons: ['Same two colors, swapped.'] });
  });

  it('Ireland and Côte d’Ivoire find each other, as reversed', () => {
    for (const [a, b] of [['ireland', 'cote-divoire'], ['cote-divoire', 'ireland']] as const) {
      expect(ids(ref(a), 2)).toEqual([a, b]);
      expect(find(ref(a), b)).toMatchObject({ band: 'Close cousin', reasons: ['Same colors in the opposite order.'] });
    }
  });

  it('the Netherlands and Luxembourg are twins', () => {
    expect(ids(ref('netherlands'), 2)).toEqual(['netherlands', 'luxembourg']);
    expect(ids(ref('luxembourg'), 2)).toEqual(['luxembourg', 'netherlands']);
    expect(find(ref('netherlands'), 'luxembourg')).toMatchObject({ band: 'Twin' });
    expect(find(ref('netherlands'), 'luxembourg')!.reasons[0]).toContain('Only the shade differs.');
  });

  it('edging tells Denmark from Norway', () => {
    const danish = createFromLayout('nordic-cross', [P.red, P.white]);
    const bare = createFromLayout('nordic-cross', [P.red, P.navy]);
    const edged = setFimbriation(bare, bare.overlays[0]!.id, { hex: P.white });
    expect(ids(danish, 1)).toEqual(['denmark']);
    expect(find(danish, 'denmark')!.band).toBe('Twin');
    expect(ids(edged, 1)).toEqual(['norway']);
    expect(find(edged, 'norway')!.band).toBe('Twin');
    expect(find(danish, 'norway')!.band).toBe('Distant relative');
    expect(find(danish, 'norway')!.reasons).toContain('Norway also has a white outline.');
    expect(find(bare, 'norway')).toMatchObject({ band: 'Close cousin' });
    expect(find(bare, 'norway')!.reasons).toContain('Only the white outline differs.');
  });

  it.each(REFERENCE_FLAGS.filter((f) => f.matchable).map((f) => f.id))('%s is its own top match, or its declared duplicate is', (id) => {
    const [first] = top(ref(id), 1);
    expect(DUPLICATE_DESIGNS.find((group) => group.includes(id)) ?? [id]).toContain(first!.id);
    expect(first!.score).toBe(1);
    // A duplicate whose emblem is left out stands in the group below.
    expect(groupRelatives(ref(id), { limit: 2 }).flatMap((g) => g.members.map((r) => r.id))).toContain(id);
  });
});

describe('bands and reasons', () => {
  it('never calls a simplified flag a twin', () => {
    const simplified = new Set(REFERENCE_FLAGS.filter((f) => f.simplified).map((f) => f.id));
    for (const f of REFERENCE_FLAGS) {
      for (const r of top(f.doc, 1000)) if (simplified.has(r.id)) expect(r.band).not.toBe('Twin');
    }
    const mexico = find(ref('mexico'), 'mexico')!;
    expect(mexico.band).toBe('Close cousin');
    expect(mexico.reasons.join(' ')).toContain('the coat of arms is left out.');
  });

  it('names a symbol that only one of the two has', () => {
    expect(find(ref('bolivia'), 'ghana')!.reasons).toContain('Ghana also has a star.');
    expect(find(ref('ghana'), 'bolivia')!.reasons).toContain('Yours also has a star.');
    expect(find(ref('ghana'), 'bolivia')!.band).toBe('Close cousin');
  });

  it('sees swapped, reordered and turned colors', () => {
    expect(find(ref('cuba'), 'puerto-rico')).toMatchObject({ band: 'Close cousin', reasons: ['Same layout, with red and blue swapped.'] });
    expect(find(ref('netherlands'), 'russia')).toMatchObject({ band: 'Distant relative' });
    expect(find(createFromLayout('horizontal-triband', [P.blue, P.white, P.red]), 'france')!.reasons[0]).toBe(
      'Same colors in the same order, but your stripes are level and these are upright.',
    );
  });

  it('recognizes the same picture built another way', () => {
    const fess: FlagDoc = {
      ...ref('austria'),
      field: { type: 'plain', colors: [0] },
      overlays: [{ id: 'fess', type: 'fess', y: 0.5, width: 1 / 3, color: 1 }],
    };
    expect(top(fess, 1)[0]).toMatchObject({ id: 'austria', band: 'Twin' });
  });

  it('finds the real flag behind each of the later layouts', () => {
    const { white: W, green: G, red: R, blue: B, black: K, yellow: Y } = P;
    const cases: Array<[LayoutId, string[], string]> = [
      ['hoist-trapezoid', [G, W, R, K], 'kuwait'],
      ['corner-rays', [B, Y, R, W, G], 'seychelles'],
      ['pile-bicolor', [G, B, R], 'eritrea'],
      ['saltire-per-saltire', [G, K, G, K, Y], 'jamaica'],
      ['cross-quarters', [B, R, R, B, W], 'dominican-republic'],
      ['hoist-band-stripes', [G, W, K, R], 'united-arab-emirates'],
      ['fimbriated-triband', [K, W, R, W, G], 'kenya'],
      ['cross-saltire', [B, W, R, W, R], 'united-kingdom'],
      ['disc', [G, R], 'bangladesh'],
    ];
    for (const [layout, colors, id] of cases) expect([layout, ids(createFromLayout(layout, colors), 1)]).toEqual([layout, [id]]);
  });

  it('tells wavy stripes from straight ones', () => {
    const flat = createFromLayout('horizontal-triband');
    const wavy = { ...flat, field: { ...flat.field, wave: { count: 4, depth: 0.08 } } } as FlagDoc;
    const r = find(wavy, 'netherlands')!;
    expect(r.band).toBe('Distant relative');
    expect(r.reasons[0]).toMatch(/your stripes are wavy and these are straight/);
  });

  it('gives sentences, sorted by score, within the limit', () => {
    for (const layout of LAYOUTS) {
      const found = top(layout.create(), 8);
      expect(found.length).toBeLessThanOrEqual(8);
      expect(found.map((r) => r.score)).toEqual(found.map((r) => r.score).sort((a, b) => b - a));
      for (const reason of found.flatMap((r) => r.reasons)) expect(reason).toMatch(/^\p{Lu}.*\.$/u);
    }
  });
});

describe('verdict', () => {
  it('follows the copy rules', () => {
    expect(verdict(ref('indonesia'), { kinds: NATIONS })).toMatchObject({ fact: 'Very close to Indonesia and Monaco.', dryLine: 'It is a popular arrangement.' });
    expect(verdict(ref('jamaica'))).toMatchObject({ fact: 'Very close to Jamaica.', dryLine: 'Jamaica got there first.' });
    expect(verdict(ref('united-states')).dryLine).toBe('The United States got there first.');
    expect(verdict(ref('brazil')).fact).toBe('No exact match. Closest: Brazil.');
    const odd = createFromLayout('gyronny', [P.purple, P.orange]);
    expect(verdict(odd)).toEqual({ fact: 'No close match in our set.', dryLine: 'You may have invented something.', flags: [], closeness: 0 });
  });

  it('keeps the Romania and Chad remark for that pair', () => {
    for (const f of REFERENCE_FLAGS) {
      const v = verdict(f.doc);
      expect(v.flags.length).toBeLessThanOrEqual(2);
      if (v.dryLine === 'They have already discussed this.') expect(['chad', 'romania', 'moldova', 'andorra']).toContain(f.id);
      const copy = [v.fact, v.dryLine, ...top(f.doc, 1000).flatMap((r) => r.reasons)].join(' ');
      expect(copy).not.toMatch(/unique/i);
    }
  });
});

describe('regions and cities', () => {
  const redWhite = createFromLayout('bicolor', [P.red, P.white]);

  it('gathers flags of one design into one result, the best known first', () => {
    const [first, second] = groupRelatives(redWhite);
    expect(first!.band).toBe('Twin');
    expect(first!.members.slice(0, 2).map((r) => r.id)).toEqual(['indonesia', 'monaco']);
    expect(first!.members.map((r) => r.id)).toEqual(expect.arrayContaining(['de-hesse', 'at-vienna', 'de-city-nuremberg']));
    const kinds = ['national', 'territory', 'regional', 'city'];
    const ranks = first!.members.map((r) => kinds.indexOf(r.kind));
    expect(ranks).toEqual([...ranks].sort());
    // The simplified ones are held down together, with the reason.
    expect(second).toMatchObject({ band: 'Close cousin', reasons: expect.arrayContaining(['Our drawings of these flags are simplified.']) });
    expect(second!.members.every((r) => r.simplified)).toBe(true);
    for (const f of REFERENCE_FLAGS) {
      const seen = groupRelatives(f.doc, { limit: 8 }).flatMap((g) => g.members.map((r) => r.id));
      expect(new Set(seen).size).toBe(seen.length);
    }
  });

  it('keeps the verdict short, with the country of a region', () => {
    expect(verdict(redWhite)).toMatchObject({ fact: expect.stringMatching(/^Very close to Indonesia, Monaco and \d+ others\.$/), dryLine: 'It is a popular arrangement.' });
    expect(verdict(ref('de-hesse')).fact).toMatch(/^Very close to Hesse \(Germany\), Indonesia and \d+ others\.$/);
    expect(verdict(ref('us-georgia')).fact).toBe('No exact match. Closest: Georgia (U.S. state).');
    expect(verdict(ref('us-texas'))).toMatchObject({ fact: 'Very close to Texas (United States).', dryLine: 'Texas got there first.' });
    for (const f of REFERENCE_FLAGS) expect(verdict(f.doc).fact.length).toBeLessThan(150);
  });

  it('writes names', () => {
    const [a, b, c, d] = ['Hesse', 'Vienna', 'Lille', 'Upper Austria'].map((name, i) => ({ name, country: ['Germany', 'Austria', 'France', 'Austria'][i]! }));
    expect(nameInFull(d!)).toBe('Upper Austria');
    expect(nameInFull({ name: 'Ohio', country: 'the United States' })).toBe('Ohio (United States)');
    expect(nameSeveral([a!])).toBe('Hesse (Germany)');
    expect(nameSeveral([a!, b!, c!])).toBe('Hesse (Germany), Vienna (Austria) and Lille (France)');
    expect(nameSeveral([a!, b!, c!, d!])).toBe('Hesse (Germany), Vienna (Austria) and 2 others');
  });

  it('never offers a flag that is bare only because its emblem is left out', () => {
    const bare = new Set(REFERENCE_FLAGS.filter((f) => !f.matchable).map((f) => f.id));
    for (const hex of [P.blue, P.navy, '#002868', P.yellow, P.green, P.red, P.black]) {
      const doc: FlagDoc = { ...ref('us-nebraska'), palette: [hex] };
      expect(top(doc, 1000).filter((r) => bare.has(r.id))).toEqual([]);
    }
    expect(top({ ...ref('us-nebraska') }, 1000).map((r) => r.id)).not.toContain('us-nebraska');
    expect(verdict({ ...ref('bo-beni') }).fact).toBe('Very close to Beni (Bolivia).');
  });

  it('does not take an emblem made of pieces for a plain field', () => {
    const green: FlagDoc = { ...ref('bo-beni') };
    expect(find(green, 'it-umbria')?.reasons.join(' ') ?? '').not.toContain('Only the shade differs');
  });

  it('compares with the kinds it is asked for', () => {
    for (const kinds of [NATIONS, ['regional'], ['city']] as ReferenceKind[][]) {
      const found = findRelatives(redWhite, { limit: 1000, kinds });
      expect(found.length).toBeGreaterThan(5);
      expect(found.every((r) => kinds.includes(r.kind))).toBe(true);
      expect(verdict(redWhite, { kinds }).flags.every((r) => kinds.includes(r.kind))).toBe(true);
    }
    expect(verdict(redWhite, { kinds: NATIONS }).fact).toBe('Very close to Indonesia and Monaco.');
  });

  it('puts the better-known flag first when two are as close', () => {
    // Yemen and Iraq share one drawing, and so do Baden-Württemberg and Munich.
    expect(ids(ref('iraq'), 2)).toEqual(['yemen', 'iraq']);
    expect(ids(ref('de-city-munich'), 2)).toEqual(['de-baden-wurttemberg', 'de-city-munich']);
    expect(ids(createFromLayout('centered-cross', [P.white, P.red]), 1)).toEqual(['england']);
    // Tenerife's blue is a hair closer to this one. It is still Scotland's flag.
    expect(groupRelatives(createFromLayout('saltire', [P.blue, P.white]))[0]!.members.map((r) => r.id)).toEqual(['scotland', 'es-tenerife']);
  });

  it('calls no flag with a stand-in for an emblem more than a distant relative', () => {
    const standIns = REFERENCE_FLAGS.filter((f) => f.standIn);
    for (const f of standIns) {
      const self = find(f.doc, f.id)!;
      expect([f.id, self.band]).toEqual([f.id, 'Distant relative']);
      expect(self.reasons.at(-1)).toMatch(/^Our drawing is simplified: /);
    }
    const ids = new Set(standIns.map((f) => f.id));
    for (const r of LAYOUTS.flatMap((l) => top(l.create(), 1000))) if (ids.has(r.id)) expect(['Distant relative', 'Same layout']).toContain(r.band);
  });
});

describe('speed', () => {
  it('answers one query in under 100 ms', () => {
    prepareReference();
    const doc = setLayerColor(ref('united-states'), 'canton', '#123456');
    const start = Date.now();
    verdict(doc);
    groupRelatives(doc);
    expect(Date.now() - start).toBeLessThan(100);
  });

  it('prepares the set in short slices', () => {
    // A copy, because each set is prepared once.
    const copy = SUBNATIONAL_FLAGS.map((f) => ({ ...f, matchable: false }));
    const slices: number[] = [];
    for (let done = false; !done;) {
      const start = Date.now();
      done = prepareReference(6, copy);
      slices.push(Date.now() - start);
    }
    expect(slices.length).toBeGreaterThan(3);
    // The odd slice may be held up by something else on the machine.
    expect(slices.filter((ms) => ms > 16).length).toBeLessThanOrEqual(1);
  });
});
