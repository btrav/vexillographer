import {
  LIMITS, type Arrangement, type Charge, type Field, type FlagDoc, type Overlay, type OverlayType,
} from '@flag-maker/flag-core';
import { findCharge, findOverlay } from './editing';

/** One editable number of a part. Ranges repeat the core schema, which has the last word (see `migrate`). */
export interface Dimension {
  key: string;
  label: string;
  /** What the number is measured in. */
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  integer?: boolean;
  set(value: number): FlagDoc;
}

type Spec = [prop: string, label: string, unit: string, min: number, max: number];
const W = 'of the width';
const H = 'of the height';
const thickness = (label = 'Thickness'): Spec => ['width', label, H, 0.01, 0.7];

const OVERLAY_SPECS: Record<OverlayType, Spec[]> = {
  canton: [['w', 'Width', W, 0.02, 1], ['h', 'Height', H, 0.02, 1]],
  cross: [thickness()],
  'nordic-cross': [['x', 'Upright at', W, 0.1, 0.9], thickness()],
  saltire: [thickness()],
  pall: [['x', 'Arms meet at', W, 0.1, 0.9], thickness()],
  'hoist-triangle': [['depth', 'Reach', W, 0.02, 1], ['base', 'Base', H, 0.02, 1]],
  chevron: [['depth', 'Reach', 'of the flag', 0.02, 1], thickness()],
  pile: [['length', 'Length', 'of the flag', 0.02, 1], ['base', 'Base', 'of the side', 0.02, 1]],
  bend: [thickness()],
  border: [['width', 'Thickness', H, 0.01, 0.45]],
  'hoist-band': [['width', 'Width', W, 0.02, 1]],
  lozenge: [['w', 'Width', W, 0.02, 1], ['h', 'Height', H, 0.02, 1]],
  fess: [['y', 'Center at', H, 0, 1], ['width', 'Height', H, 0.02, 1]],
  pale: [['x', 'Center at', W, 0, 1], ['width', 'Width', W, 0.02, 1]],
};

const patchOverlay = (doc: FlagDoc, id: string, patch: object): FlagDoc => ({
  ...doc,
  overlays: doc.overlays.map((o) => (o.id === id ? ({ ...o, ...patch } as Overlay) : o)),
});
export const patchCharge = (doc: FlagDoc, id: string, patch: Partial<Charge>): FlagDoc => ({
  ...doc,
  charges: doc.charges.map((c) => (c.id === id ? { ...c, ...patch } : c)),
});

/** Change how many stripes there are. New stripes carry on the rhythm: red, white, red is followed by white. */
export function setStripeCount(doc: FlagDoc, count: number): FlagDoc {
  const { field } = doc;
  if (field.type !== 'stripes') return doc;
  const { weights, ...rest } = field;
  const repeats = field.colors.length < field.count;
  const old = field.colors;
  let period = 1;
  while (old.some((c, i) => c !== old[i % period])) period++;
  const colors = repeats
    ? field.colors.slice(0, count)
    : Array.from({ length: count }, (_, i) => old[i] ?? old[i % period]!);
  return {
    ...doc,
    field: { ...rest, count, colors, ...(weights ? { weights: Array.from({ length: count }, (_, i) => weights[i] ?? 1) } : {}) },
  };
}

/** Set the relative width of every stripe that has the nth color. */
function setStripeWeight(doc: FlagDoc, field: Extract<Field, { type: 'stripes' }>, n: number, value: number): FlagDoc {
  const { weights, ...rest } = field;
  const next = Array.from({ length: field.count }, (_, i) => (i % field.colors.length === n ? value : (weights?.[i] ?? 1)));
  const equal = next.every((w) => w === next[0]);
  return { ...doc, field: equal ? rest : { ...rest, weights: next } };
}

function fieldDimensions(doc: FlagDoc, n: number): Dimension[] {
  const { field } = doc;
  const whole = { step: 1, integer: true } as const;
  switch (field.type) {
    case 'stripes':
      return [
        { key: 'count', label: 'Stripes', unit: 'in all', value: field.count, min: 2, max: LIMITS.stripes, ...whole, set: (v) => setStripeCount(doc, v) },
        {
          key: 'weight',
          label: field.orientation === 'vertical' ? 'Stripe width' : 'Stripe height',
          unit: 'next to the others',
          value: field.weights?.[n] ?? 1,
          min: 0.05,
          max: 100,
          step: 0.25,
          set: (v) => setStripeWeight(doc, field, n, v),
        },
      ];
    case 'checky':
      return [
        { key: 'columns', label: 'Columns', unit: 'across', value: field.columns, min: 2, max: 24, ...whole, set: (v) => ({ ...doc, field: { ...field, columns: v } }) },
        { key: 'rows', label: 'Rows', unit: 'down', value: field.rows, min: 2, max: 24, ...whole, set: (v) => ({ ...doc, field: { ...field, rows: v } }) },
      ];
    case 'gyronny':
      return [
        { key: 'rays', label: 'Wedges', unit: 'an even number', value: field.rays, min: 4, max: 32, step: 2, integer: true, set: (v) => ({ ...doc, field: { ...field, rays: v } }) },
      ];
    default:
      return [];
  }
}

function overlayDimensions(doc: FlagDoc, overlay: Overlay): Dimension[] {
  const values = overlay as unknown as Record<string, number>;
  const inCanton = overlay.type !== 'canton' && overlay.region !== undefined;
  const list = OVERLAY_SPECS[overlay.type].map(([prop, label, unit, min, max]): Dimension => ({
    key: prop,
    label,
    unit: inCanton ? unit.replace(/^of the (width|height|flag)$/, (_, side: string) => (side === 'flag' ? 'of the canton' : `of the canton ${side}`)) : unit,
    value: values[prop]!,
    // The teeth are part of the band's width.
    min: overlay.type === 'hoist-band' && overlay.serration ? Math.max(min, overlay.serration.depth) : min,
    max,
    step: 0.01,
    set: (v) => patchOverlay(doc, overlay.id, { [prop]: v }),
  }));
  if (overlay.type === 'hoist-band' && overlay.serration) {
    const { serration } = overlay;
    list.push(
      { key: 'teeth', label: 'Teeth', unit: 'points', value: serration.teeth, min: 2, max: 30, step: 1, integer: true, set: (v) => patchOverlay(doc, overlay.id, { serration: { ...serration, teeth: v } }) },
      { key: 'tooth-depth', label: 'Tooth length', unit: W, value: serration.depth, min: 0.01, max: Math.min(0.5, overlay.width), step: 0.01, set: (v) => patchOverlay(doc, overlay.id, { serration: { ...serration, depth: v } }) },
    );
  }
  if (overlay.fimbriation) {
    const { fimbriation } = overlay;
    list.push({ key: 'edging', label: 'Outline', unit: inCanton ? 'of the canton height' : H, value: fimbriation.width, min: 0.002, max: 0.3, step: 0.01, set: (v) => patchOverlay(doc, overlay.id, { fimbriation: { ...fimbriation, width: v } }) });
  }
  return list;
}

function chargeDimensions(doc: FlagDoc, charge: Charge): Dimension[] {
  const own = (prop: 'x' | 'y' | 'size' | 'rotation', label: string, unit: string, min: number, max: number, step: number): Dimension => ({
    key: prop, label, unit, min, max, step, value: charge[prop], set: (v) => patchCharge(doc, charge.id, { [prop]: v }),
  });
  const list = [
    own('size', 'Size', H, 0.01, 1.5, 0.01),
    own('rotation', 'Turn', 'degrees', -360, 360, 5),
    own('x', 'Across', W, 0, 1, 0.01),
    own('y', 'Down', H, 0, 1, 0.01),
  ];
  const { arrangement } = charge;
  if (arrangement.type === 'single') return list;
  const values = arrangement as unknown as Record<string, number>;
  const arranged = (prop: string, label: string, unit: string, min: number, max: number, step: number, integer = false): Dimension => ({
    key: prop, label, unit, min, max, step, integer, value: values[prop]!,
    set: (v) => patchCharge(doc, charge.id, { arrangement: { ...arrangement, [prop]: v } as Arrangement }),
  });
  list.push(arranged('count', 'Copies', 'in all', 2, LIMITS.chargeCount, 1, true));
  if (arrangement.type === 'row') {
    list.push(arranged('spacing', 'Spacing', H, 0.01, 2, 0.01), arranged('angle', 'Slope', 'degrees', -360, 360, 5));
  } else {
    list.push(arranged('radius', 'Radius', H, 0.01, 1, 0.01));
    if (arrangement.type === 'ring') list.push(arranged('start', 'Start at', 'degrees from top', -360, 360, 5));
    else list.push(arranged('from', 'From', 'degrees from top', -360, 360, 5), arranged('to', 'To', 'degrees from top', -360, 360, 5));
  }
  return list;
}

/** Every number that can be changed for the selected part. Empty when its shape is fixed by the layout. */
export function dimensionsOf(doc: FlagDoc, layerId: string): Dimension[] {
  if (layerId.startsWith('field.')) return fieldDimensions(doc, Number(layerId.slice(6)));
  const overlay = findOverlay(doc, layerId);
  if (overlay) return overlayDimensions(doc, overlay);
  const charge = findCharge(doc, layerId);
  return charge ? chargeDimensions(doc, charge) : [];
}

export function setSerrated(doc: FlagDoc, id: string, on: boolean): FlagDoc {
  const overlay = findOverlay(doc, id);
  if (overlay?.type !== 'hoist-band') return doc;
  const { serration: _, ...plain } = overlay;
  const next: Overlay = on ? { ...plain, serration: { teeth: 7, depth: Math.max(0.01, Math.min(0.1, overlay.width)) } } : plain;
  return { ...doc, overlays: doc.overlays.map((o) => (o === overlay ? next : o)) };
}

/** Rearrange a symbol. The number of copies carries over between row, ring and arc. */
export function setArrangement(doc: FlagDoc, id: string, type: Arrangement['type']): FlagDoc {
  const charge = findCharge(doc, id);
  if (!charge || charge.arrangement.type === type) return doc;
  const old = charge.arrangement;
  const others = doc.charges.reduce((n, c) => n + (c === charge ? 0 : c.arrangement.type === 'single' ? 1 : c.arrangement.count), 0);
  const count = Math.max(2, Math.min(old.type === 'single' ? (type === 'row' ? 3 : 5) : old.count, LIMITS.chargeTotal - others));
  const radius = Math.min(1, Math.max(0.3, charge.size));
  const next: Record<Arrangement['type'], Arrangement> = {
    single: { type: 'single' },
    row: { type: 'row', count, spacing: Math.min(2, charge.size * 1.2), angle: 0 },
    ring: { type: 'ring', count, radius, start: 0, orient: 'upright' },
    arc: { type: 'arc', count, radius, from: -90, to: 90, orient: 'upright' },
  };
  return patchCharge(doc, id, { arrangement: next[type] });
}
