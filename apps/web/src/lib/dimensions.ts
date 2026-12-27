import {
  LIMITS, normalizePalette, OVERLAY_RANGES, RANGES, type Arrangement, type Charge, type Field, type FlagDoc, type Overlay, type OverlayType, type Range,
} from '@vexillographer/flag-core';
import { findCharge, findOverlay } from './editing';

/** One editable number of a part, with its range from the core schema. */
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

type Spec = [prop: string, label: string, unit: string];
const W = 'of the width';
const H = 'of the height';
const thickness = (label = 'Thickness'): Spec => ['width', label, H];

const OVERLAY_SPECS: Record<OverlayType, Spec[]> = {
  canton: [['w', 'Width', W], ['h', 'Height', H]],
  cross: [thickness()],
  'nordic-cross': [['x', 'Upright at', W], thickness()],
  saltire: [thickness()],
  pall: [['x', 'Arms meet at', W], thickness()],
  'hoist-triangle': [['depth', 'Reach', W], ['base', 'Base', H]],
  'hoist-trapezoid': [['depth', 'Reach', W], ['base', 'Height at the pole', H], ['end', 'Height at the far side', H]],
  chevron: [['depth', 'Reach', 'of the flag'], thickness()],
  pile: [['length', 'Length', 'of the flag'], ['base', 'Base', 'of the side']],
  bend: [thickness()],
  border: [['width', 'Thickness', H]],
  'hoist-band': [['width', 'Width', W]],
  lozenge: [['w', 'Width', W], ['h', 'Height', H]],
  fess: [['y', 'Center at', H], ['width', 'Height', H]],
  pale: [['x', 'Center at', W], ['width', 'Width', W]],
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

/** Change how many rays there are. New ones carry on the rhythm of the colors, like new stripes. */
function setRayCount(doc: FlagDoc, count: number): FlagDoc {
  const { field } = doc;
  if (field.type !== 'corner-rays') return doc;
  const { weights, colors: old, ...rest } = field;
  const colors = Array.from({ length: count }, (_, i) => old[i % old.length]!);
  return normalizePalette({ ...doc, field: { ...rest, colors, ...(weights ? { weights: colors.map((_, i) => weights[i] ?? 1) } : {}) } });
}

/** The waves of a wavy striped field. Every edge has the same ones. */
function waveDimensions(doc: FlagDoc, field: Extract<Field, { type: 'stripes' }>): Dimension[] {
  const { wave } = field;
  if (!wave) return [];
  const set = (patch: Partial<typeof wave>): FlagDoc => ({ ...doc, field: { ...field, wave: { ...wave, ...patch } } });
  return [
    { key: 'waves', label: 'Waves', unit: 'along each edge', value: wave.count, ...RANGES.wave.count, step: 1, integer: true, set: (count) => set({ count }) },
    { key: 'wave-height', label: 'Wave height', unit: H, value: wave.depth, ...RANGES.wave.depth, step: 0.01, set: (depth) => set({ depth }) },
  ];
}

/** Give the edges between stripes waves, or make them straight. */
export function setWavy(doc: FlagDoc, on: boolean): FlagDoc {
  const { field } = doc;
  if (field.type !== 'stripes') return doc;
  const { wave: _, ...straight } = field;
  return { ...doc, field: on ? { ...straight, wave: { count: 4, depth: 0.07 } } : straight };
}

/** Set the arms of a saltire to one side of their diagonals, or center them. */
export function setOffset(doc: FlagDoc, id: string, on: boolean): FlagDoc {
  const overlay = findOverlay(doc, id);
  if (overlay?.type !== 'saltire') return doc;
  const { offset: _, ...centered } = overlay;
  const next: Overlay = on ? { ...centered, offset: true } : centered;
  return { ...doc, overlays: doc.overlays.map((o) => (o === overlay ? next : o)) };
}

function fieldDimensions(doc: FlagDoc, n: number): Dimension[] {
  const { field } = doc;
  const whole = { step: 1, integer: true } as const;
  switch (field.type) {
    case 'stripes':
      return [
        { key: 'count', label: 'Stripes', unit: 'in all', value: field.count, ...RANGES.stripes, ...whole, set: (v) => setStripeCount(doc, v) },
        {
          key: 'weight',
          label: field.orientation === 'vertical' ? 'Stripe width' : 'Stripe height',
          unit: 'next to the others',
          value: field.weights?.[n] ?? 1,
          ...RANGES.stripeWeight,
          step: 0.25,
          set: (v) => setStripeWeight(doc, field, n, v),
        },
        ...waveDimensions(doc, field),
      ];
    case 'corner-rays':
      return [
        { key: 'count', label: 'Rays', unit: 'in all', value: field.colors.length, ...RANGES.cornerRays, ...whole, set: (v) => setRayCount(doc, v) },
        {
          key: 'weight', label: 'Ray width', unit: 'next to the others', value: field.weights?.[n] ?? 1, ...RANGES.stripeWeight, step: 0.25,
          set: (v) => {
            const { weights, ...rest } = field;
            const next = field.colors.map((_, i) => (i === n ? v : (weights?.[i] ?? 1)));
            return { ...doc, field: next.every((w) => w === next[0]) ? rest : { ...rest, weights: next } };
          },
        },
      ];
    case 'checky':
      return [
        { key: 'columns', label: 'Columns', unit: 'across', value: field.columns, ...RANGES.checks, ...whole, set: (v) => ({ ...doc, field: { ...field, columns: v } }) },
        { key: 'rows', label: 'Rows', unit: 'down', value: field.rows, ...RANGES.checks, ...whole, set: (v) => ({ ...doc, field: { ...field, rows: v } }) },
      ];
    case 'gyronny':
      return [
        { key: 'rays', label: 'Wedges', unit: 'an even number', value: field.rays, ...RANGES.rays, step: 2, integer: true, set: (v) => ({ ...doc, field: { ...field, rays: v } }) },
      ];
    default:
      return [];
  }
}

function overlayDimensions(doc: FlagDoc, overlay: Overlay): Dimension[] {
  const values = overlay as unknown as Record<string, number>;
  const inCanton = overlay.type !== 'canton' && overlay.region !== undefined;
  const ranges: Record<string, Range> = OVERLAY_RANGES[overlay.type];
  const list = OVERLAY_SPECS[overlay.type].map(([prop, label, unit]): Dimension => {
    const { min, max } = ranges[prop]!;
    return {
    key: prop,
    label,
    unit: inCanton ? unit.replace(/^of the (width|height|flag)$/, (_, side: string) => (side === 'flag' ? 'of the canton' : `of the canton ${side}`)) : unit,
    value: values[prop]!,
    // The teeth are part of the band's width.
    min: overlay.type === 'hoist-band' && overlay.serration ? Math.max(min, overlay.serration.depth) : min,
    max,
    step: 0.01,
    set: (v) => patchOverlay(doc, overlay.id, { [prop]: v }),
    };
  });
  if (overlay.type === 'hoist-band' && overlay.serration) {
    const { serration } = overlay;
    list.push(
      { key: 'teeth', label: 'Teeth', unit: 'points', value: serration.teeth, ...RANGES.serration.teeth, step: 1, integer: true, set: (v) => patchOverlay(doc, overlay.id, { serration: { ...serration, teeth: v } }) },
      { key: 'tooth-depth', label: 'Tooth length', unit: W, value: serration.depth, min: RANGES.serration.depth.min, max: Math.min(RANGES.serration.depth.max, overlay.width), step: 0.01, set: (v) => patchOverlay(doc, overlay.id, { serration: { ...serration, depth: v } }) },
    );
  }
  if (overlay.fimbriation) {
    const { fimbriation } = overlay;
    list.push({ key: 'edging', label: 'Outline', unit: inCanton ? 'of the canton height' : H, value: fimbriation.width, ...RANGES.fimbriation, step: 0.01, set: (v) => patchOverlay(doc, overlay.id, { fimbriation: { ...fimbriation, width: v } }) });
  }
  return list;
}

function chargeDimensions(doc: FlagDoc, charge: Charge): Dimension[] {
  const own = (prop: 'x' | 'y' | 'size' | 'rotation', label: string, unit: string, step: number): Dimension => ({
    key: prop, label, unit, ...RANGES.charge[prop], step, value: charge[prop], set: (v) => patchCharge(doc, charge.id, { [prop]: v }),
  });
  const list = [
    own('size', 'Size', H, 0.01),
    own('rotation', 'Turn', 'degrees', 5),
    own('x', 'Across', W, 0.01),
    own('y', 'Down', H, 0.01),
  ];
  const { arrangement } = charge;
  if (arrangement.type === 'single') return list;
  const values = arrangement as unknown as Record<string, number>;
  const arranged = (prop: string, label: string, unit: string, { min, max }: Range, step: number, integer = false): Dimension => ({
    key: prop, label, unit, min, max, step, integer, value: values[prop]!,
    set: (v) => patchCharge(doc, charge.id, { arrangement: { ...arrangement, [prop]: v } as Arrangement }),
  });
  const { count, spacing, radius, degrees } = RANGES.arrangement;
  list.push(arranged('count', 'Copies', 'in all', count, 1, true));
  if (arrangement.type === 'row') {
    list.push(arranged('spacing', 'Spacing', H, spacing, 0.01), arranged('angle', 'Slope', 'degrees', degrees, 5));
  } else {
    list.push(arranged('radius', 'Radius', H, radius, 0.01));
    if (arrangement.type === 'ring') list.push(arranged('start', 'Start at', 'degrees from top', degrees, 5));
    else list.push(arranged('from', 'From', 'degrees from top', degrees, 5), arranged('to', 'To', 'degrees from top', degrees, 5));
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
    row: { type: 'row', count, spacing: Math.min(RANGES.arrangement.spacing.max, charge.size * 1.2), angle: 0 },
    ring: { type: 'ring', count, radius, start: 0, orient: 'upright' },
    arc: { type: 'arc', count, radius, from: -90, to: 90, orient: 'upright' },
  };
  return patchCharge(doc, id, { arrangement: next[type] });
}
