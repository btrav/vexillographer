import type { Layout } from './layouts';
import type { Charge, FlagDoc, Overlay } from './schema';

/** Where a disc sits, as a fraction of the width, for each variant of the disc layout. */
const DISC_X: Readonly<Record<string, number>> = { centered: 0.5, 'toward-hoist': 0.45 };

/** Turn the current layout another way without losing sizes, colors or symbols. */
export function applyVariant(doc: FlagDoc, variant: string): FlagDoc {
  let { field } = doc;
  if (field.type === 'stripes' && (variant === 'horizontal' || variant === 'vertical')) field = { ...field, orientation: variant };
  if (field.type === 'diagonal' && (variant === 'bend' || variant === 'bend-sinister')) field = { ...field, direction: variant };
  if (field.type === 'gyronny' && (variant === '8' || variant === '16')) field = { ...field, rays: Number(variant) };
  if (field.type === 'corner-rays' && (variant === 'lower-hoist' || variant === 'upper-hoist')) field = { ...field, corner: variant };
  const x = DISC_X[variant];
  const charges = x === undefined ? doc.charges : doc.charges.map((c, i): Charge => (i === 0 && isLoneDisc(c) ? { ...c, x } : c));
  const overlays = doc.overlays.map((o): Overlay => {
    if (o.type === 'bend' && (variant === 'bend' || variant === 'bend-sinister')) return { ...o, direction: variant };
    if (o.type === 'pile' && (variant === 'hoist' || variant === 'fly')) return { ...o, from: variant };
    // The two directions run along different sides, so the reach starts from the layout's own value.
    if (o.type === 'chevron' && (variant === 'hoist' || variant === 'bottom') && o.from !== variant) {
      return { ...o, from: variant, depth: variant === 'bottom' ? 0.75 : 0.55 };
    }
    return o;
  });
  return { ...doc, field, overlays, charges };
}

/** One disc, which the disc layout is built on. */
export const isLoneDisc = (c: Charge | undefined): boolean => c?.charge === 'disc' && c.arrangement.type === 'single';

/** Which of a layout's variants the document shows, if any. */
export function currentVariant(doc: FlagDoc, layout: Layout): string | null {
  const shape = (d: FlagDoc) => JSON.stringify([d.field, d.overlays, d.charges]);
  return layout.variants.find((v) => shape(applyVariant(doc, v.id)) === shape(doc))?.id ?? null;
}
