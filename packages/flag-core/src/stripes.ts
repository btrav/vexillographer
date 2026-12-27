import type { Field } from './schema';

/** Thinner than this share of the narrowest stripe beside it, a stripe reads as edging. */
export const EDGING_SHARE = 0.55;

/**
 * Three stripes kept apart by a thin one on each side of the middle: Botswana, Kenya. Judged by width
 * alone, so that changing a color does not change what the parts are called.
 */
export function isEdgedTriband(field: Field): boolean {
  if (field.type !== 'stripes' || field.count !== 5 || field.colors.length !== 5 || !field.weights || field.wave) return false;
  const [a, b, c, d, e] = field.weights as [number, number, number, number, number];
  return Math.max(b, d) <= EDGING_SHARE * Math.min(a, c, e);
}
