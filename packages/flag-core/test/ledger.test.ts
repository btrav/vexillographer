import { expect, it } from 'vitest';
import { CHARGES, FIXTURES, LEDGER } from '../src';

const keys = (kind: 'charge' | 'fixture') => LEDGER.filter((e) => e.kind === kind).map((e) => e.id).sort();

it('lists every charge and fixture exactly once, and nothing else', () => {
  expect(keys('charge')).toEqual(CHARGES.map((c) => c.id).sort());
  expect(keys('fixture')).toEqual(FIXTURES.map((f) => f.id).sort());
});

it('names an author, a source and a license for each', () => {
  for (const e of LEDGER) for (const v of [e.author, e.source, e.license]) expect(v.trim()).not.toBe('');
});
