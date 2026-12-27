import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../fixtures';
import { migrate } from '../migrate';
import {
  DUPLICATE_DESIGNS, getReferenceFlag, NATIONAL_FLAGS, REFERENCE_COUNT, REFERENCE_COUNTS, REFERENCE_FLAGS, REFERENCE_PROVENANCE,
  REFERENCE_SKIPPED, SUBNATIONAL_FLAGS, UNMATCHABLE_COUNTS, type ReferenceFlag, type ReferenceKind,
} from './index';
import { STAND_INS } from './standIns';

const KINDS: readonly ReferenceKind[] = ['national', 'territory', 'regional', 'city'];
const tally = (flags: readonly ReferenceFlag[]) => Object.fromEntries(KINDS.map((k) => [k, flags.filter((f) => f.kind === k).length]));

describe('reference set', () => {
  it('covers more than 230 nations and territories and 500 regions and cities, with distinct ids and names', () => {
    expect(NATIONAL_FLAGS.length).toBeGreaterThan(230);
    expect(SUBNATIONAL_FLAGS.length).toBeGreaterThan(500);
    expect(REFERENCE_FLAGS.length).toBe(NATIONAL_FLAGS.length + SUBNATIONAL_FLAGS.length);
    expect(REFERENCE_FLAGS.map((f) => f.id)).toEqual(REFERENCE_FLAGS.map((f) => f.id).sort());
    expect(new Set(REFERENCE_FLAGS.map((f) => f.id)).size).toBe(REFERENCE_FLAGS.length);
    expect(new Set(REFERENCE_FLAGS.map((f) => f.name.replace(/^the /, '').toLowerCase())).size).toBe(REFERENCE_FLAGS.length);
  });

  it('is counted by kind', () => {
    expect(REFERENCE_COUNT).toBe(REFERENCE_FLAGS.length);
    expect(tally(REFERENCE_FLAGS)).toEqual(REFERENCE_COUNTS);
    expect(tally(REFERENCE_FLAGS.filter((f) => !f.matchable))).toEqual(UNMATCHABLE_COUNTS);
  });

  it('names the country of every region and city, and of nothing else', () => {
    for (const f of NATIONAL_FLAGS) expect([f.id, f.country, /national|territory/.test(f.kind)]).toEqual([f.id, undefined, true]);
    for (const f of SUBNATIONAL_FLAGS) expect([f.id, Boolean(f.country), /regional|city/.test(f.kind)]).toEqual([f.id, true, true]);
    expect(getReferenceFlag('scotland')?.kind).toBe('territory');
    expect(getReferenceFlag('us-georgia')?.name).toBe('Georgia (U.S. state)');
  });

  it('matches no flag that is only a plain field because its emblem is left out', () => {
    expect(getReferenceFlag('us-nebraska')).toMatchObject({ matchable: false, simplified: true });
    // These really are one plain color.
    for (const id of ['bo-beni', 'bo-cochabamba', 'bo-oruro']) expect(getReferenceFlag(id)?.matchable).toBe(true);
    for (const f of REFERENCE_FLAGS.filter((r) => !r.matchable)) expect([f.doc.field.type, f.doc.overlays, f.doc.charges]).toEqual(['plain', [], []]);
  });

  it('lists as stand-ins only flags that say so', () => {
    for (const id of STAND_INS) expect([id, getReferenceFlag(id)?.simplificationNote]).toEqual([id, expect.stringMatching(/stands? in for|reduced to|drawn as|small squares/)]);
    expect(REFERENCE_FLAGS.filter((f) => f.standIn)).toHaveLength(STAND_INS.size);
  });

  it('says what was skipped and why', () => {
    for (const { name, reason } of REFERENCE_SKIPPED) expect([name, reason]).toEqual([expect.stringMatching(/./), expect.stringMatching(/\.$/)]);
  });

  it.each(REFERENCE_FLAGS.map((f) => [f.id, f] as const))('%s is a valid document', (_, f) => {
    expect(migrate(f.doc)).toEqual({ ok: true, doc: f.doc });
    expect(f.ratio).toEqual(f.doc.ratio);
    expect(f.simplificationNote !== '').toBe(f.simplified);
    if (f.simplified) {
      // The interface goes on in lower case from here, so a note must not start with a name.
      expect(f.simplificationNote).toMatch(/^(The|An?|Its|One|Two|Three|Four|Five|Six|Sixteen|Plain|Some|Small|Single|Straight|Generic|Black|White) .*\.$/);
    }
  });

  it('has no two identical designs, apart from the declared ones', () => {
    const byDesign = new Map<string, string[]>();
    for (const { id, doc: { name: _, ...design } } of REFERENCE_FLAGS) {
      const key = JSON.stringify(design);
      byDesign.set(key, [...(byDesign.get(key) ?? []), id]);
    }
    const alike = [...byDesign.values()].filter((ids) => ids.length > 1);
    expect(alike.map((ids) => ids.sort().join()).sort()).toEqual(DUPLICATE_DESIGNS.map((ids) => [...ids].sort().join()).sort());
  });

  it('has exactly one provenance record per flag', () => {
    expect(REFERENCE_PROVENANCE.map((p) => p.id).sort()).toEqual(REFERENCE_FLAGS.map((f) => f.id).sort());
    for (const p of REFERENCE_PROVENANCE) expect(p.source && p.license && p.author).toBeTruthy();
    const source = new Map(REFERENCE_PROVENANCE.map((p) => [p.id, p.source]));
    for (const f of SUBNATIONAL_FLAGS) expect([f.id, source.get(f.id)]).toEqual([f.id, f.source]);
  });

  it('reuses the core fixtures', () => {
    for (const f of FIXTURES) expect(getReferenceFlag(f.id)?.doc).toBe(f.doc);
  });

  it('keeps flags with religious script out of mashups', () => {
    for (const id of ['saudi-arabia', 'iraq', 'iran', 'afghanistan']) expect(getReferenceFlag(id)?.excludeFromMashup).toBe(true);
  });
});
