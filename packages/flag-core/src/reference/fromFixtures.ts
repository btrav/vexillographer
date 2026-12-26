import { FIXTURES } from '../fixtures';
import type { ReferenceFlag } from './types';

const ARTICLE = new Set(['netherlands', 'united-kingdom', 'united-states']);

/** The core fixtures, wrapped as reference records. The documents are the same objects. */
export const FROM_FIXTURES: readonly ReferenceFlag[] = FIXTURES.map((f) => ({
  id: f.id,
  name: ARTICLE.has(f.id) ? `the ${f.name}` : f.name,
  doc: f.doc,
  ratio: f.doc.ratio,
  simplified: f.simplified,
  simplificationNote: f.simplified ? (f.note ?? 'Some details are left out.') : '',
  colorsApproximate: true,
  needsReview: true,
  source: 'encoded from memory; unverified',
  reviewDate: null,
  excludeFromMashup: false,
}));
