import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../fixtures';
import { migrate } from '../migrate';
import { REFERENCE_COUNT, REFERENCE_FLAGS, REFERENCE_PROVENANCE, getReferenceFlag } from './index';

describe('reference set', () => {
  it('covers more than 230 flags with distinct ids and names', () => {
    expect(REFERENCE_FLAGS.length).toBeGreaterThan(230);
    expect(REFERENCE_COUNT).toBe(REFERENCE_FLAGS.length);
    expect(new Set(REFERENCE_FLAGS.map((f) => f.id)).size).toBe(REFERENCE_FLAGS.length);
    expect(new Set(REFERENCE_FLAGS.map((f) => f.name)).size).toBe(REFERENCE_FLAGS.length);
  });

  it.each(REFERENCE_FLAGS.map((f) => [f.id, f] as const))('%s is a valid document', (_, f) => {
    expect(migrate(f.doc)).toEqual({ ok: true, doc: f.doc });
    expect(f.ratio).toEqual(f.doc.ratio);
    expect(f.simplificationNote !== '').toBe(f.simplified);
    if (f.simplified) expect(f.simplificationNote).toMatch(/^(The|A|Its|Three|Five|Plain|Some) .*\.$/);
  });

  it('has no two identical designs, apart from two that differ only by the script on one', () => {
    const others = REFERENCE_FLAGS.filter((f) => f.id !== 'iraq');
    const seen = new Set(others.map(({ doc: { name: _, ...design } }) => JSON.stringify(design)));
    expect(seen.size).toBe(others.length);
  });

  it('has exactly one provenance record per flag', () => {
    expect(REFERENCE_PROVENANCE.map((p) => p.id).sort()).toEqual(REFERENCE_FLAGS.map((f) => f.id).sort());
    for (const p of REFERENCE_PROVENANCE) expect(p.source && p.license && p.author).toBeTruthy();
  });

  it('reuses the core fixtures', () => {
    for (const f of FIXTURES) expect(getReferenceFlag(f.id)?.doc).toBe(f.doc);
  });

  it('keeps flags with religious script out of mashups', () => {
    for (const id of ['saudi-arabia', 'iraq', 'iran', 'afghanistan']) expect(getReferenceFlag(id)?.excludeFromMashup).toBe(true);
  });
});
