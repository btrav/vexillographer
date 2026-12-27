import { getCharge } from './charges';
import { isEdgedTriband } from './stripes';
import type { Field, FlagDoc, Overlay, OverlayType } from './schema';

/** The thin stripes of a fimbriated triband are 'fimbriation', although their ids are those of field parts. */
export type PartKind = 'field' | 'overlay' | 'fimbriation' | 'charge';

/** A part the user can select and color. */
export interface Part {
  /** Matches `Shape.layerId`. */
  layerId: string;
  kind: PartKind;
  /** Proper term, shown first: "Saltire". */
  term: string;
  /** Plain explanation, shown beneath: "A diagonal cross." */
  explanation: string;
  /** Current color, #RRGGBB. */
  hex: string;
  /** Set when the part is kept but not drawn. */
  hidden?: true;
}

interface Info {
  term: string;
  explanation: string;
}

/** Proper term and plain explanation of every kind of overlay. */
export const OVERLAY_INFO: Readonly<Record<OverlayType, Info>> = {
  canton: { term: 'Canton', explanation: 'The box in the upper corner by the pole.' },
  cross: { term: 'Cross', explanation: 'An upright cross that meets in the center.' },
  'nordic-cross': { term: 'Nordic cross', explanation: 'A cross set toward the pole.' },
  saltire: { term: 'Saltire', explanation: 'A diagonal cross, shaped like an X.' },
  pall: { term: 'Pall', explanation: 'A Y shape on its side, open toward the pole.' },
  'hoist-triangle': { term: 'Hoist triangle', explanation: 'A triangle that stands on the pole side.' },
  'hoist-trapezoid': { term: 'Hoist trapezoid', explanation: 'A shape at the pole that narrows to a flat end.' },
  chevron: { term: 'Chevron', explanation: 'A band bent into a V shape.' },
  pile: { term: 'Pile', explanation: 'A long triangle that narrows to a point.' },
  bend: { term: 'Bend', explanation: 'A diagonal band from corner to corner.' },
  border: { term: 'Border', explanation: 'A frame around the edge. Heralds say bordure.' },
  'hoist-band': { term: 'Hoist band', explanation: 'An upright bar at the pole.' },
  lozenge: { term: 'Lozenge', explanation: 'A diamond.' },
  fess: { term: 'Fess', explanation: 'A level band across the flag.' },
  pale: { term: 'Pale', explanation: 'An upright band down the flag.' },
};

const info = (term: string, explanation: string): Info => ({ term, explanation });

function stripeInfo(field: Extract<Field, { type: 'stripes' }>): Info[] {
  const vertical = field.orientation === 'vertical';
  const start = vertical ? 'pole' : 'top';
  const n = field.colors.length;
  if (n === 1) return [info('Stripes', 'Every stripe has this color.')];
  if (n < field.count) {
    if (n === 2) {
      return [
        info('Odd stripes', `The first, third and so on, counted from the ${start}.`),
        info('Even stripes', `The second, fourth and so on, counted from the ${start}.`),
      ];
    }
    return field.colors.map((_, i) => info(`Stripe color ${i + 1}`, `Stripe ${i + 1} from the ${start}, then every ${n} stripes.`));
  }
  if (n === 2) {
    return vertical
      ? [info('Hoist half', 'Hoist: the pole side.'), info('Fly half', 'Fly: the free end.')]
      : [info('Upper half', 'The top half.'), info('Lower half', 'The bottom half.')];
  }
  if (n === 3) {
    return vertical
      ? [info('Hoist stripe', 'Hoist: the pole side.'), info('Middle stripe', 'The center.'), info('Fly stripe', 'Fly: the free end.')]
      : [info('Top stripe', 'The upper band.'), info('Middle stripe', 'The center.'), info('Bottom stripe', 'The lower band.')];
  }
  if (isEdgedTriband(field)) {
    return vertical
      ? [
          info('Hoist stripe', 'Hoist: the pole side.'),
          info('Hoist fimbriation', 'The thin edging on the pole side of the middle stripe.'),
          info('Middle stripe', 'The center.'),
          info('Fly fimbriation', 'The thin edging on the free side of the middle stripe.'),
          info('Fly stripe', 'Fly: the free end.'),
        ]
      : [
          info('Top stripe', 'The upper band.'),
          info('Upper fimbriation', 'The thin edging above the middle stripe.'),
          info('Middle stripe', 'The center.'),
          info('Lower fimbriation', 'The thin edging below the middle stripe.'),
          info('Bottom stripe', 'The lower band.'),
        ];
  }
  return field.colors.map((_, i) => info(`Stripe ${i + 1}`, `Number ${i + 1} from the ${start}.`));
}

function fieldInfo(field: Field): Info[] {
  switch (field.type) {
    case 'plain':
      return [info('Field', 'The background.')];
    case 'stripes':
      return stripeInfo(field);
    case 'quartered':
      return [
        info('Upper hoist quarter', 'The top corner by the pole.'),
        info('Upper fly quarter', 'The top corner at the free end.'),
        info('Lower hoist quarter', 'The bottom corner by the pole.'),
        info('Lower fly quarter', 'The bottom corner at the free end.'),
      ];
    case 'per-saltire':
      return [
        info('Top triangle', 'The triangle along the top edge.'),
        info('Hoist triangle', 'The triangle at the pole.'),
        info('Bottom triangle', 'The triangle along the bottom edge.'),
        info('Fly triangle', 'The triangle at the free end.'),
      ];
    case 'diagonal':
      return field.direction === 'bend'
        ? [info('Upper fly half', 'Above the diagonal, toward the free end.'), info('Lower hoist half', 'Below the diagonal, toward the pole.')]
        : [info('Upper hoist half', 'Above the diagonal, toward the pole.'), info('Lower fly half', 'Below the diagonal, toward the free end.')];
    case 'checky':
      return [info('First checks', 'The squares that match the upper corner by the pole.'), info('Second checks', 'The squares in between.')];
    case 'gyronny':
      return [info('First gyrons', 'Every other wedge, starting just right of the top center.'), info('Second gyrons', 'The wedges in between.')];
    case 'corner-rays': {
      const [first, last] = field.corner.endsWith('hoist') ? ['pole', 'free end'] : ['free end', 'pole'];
      const level = field.corner.startsWith('lower') ? 'bottom' : 'top';
      const n = field.colors.length;
      return field.colors.map((_, i) =>
        info(
          `Ray ${i + 1}`,
          i === 0 ? `Runs along the ${first} side.` : i === n - 1 ? `Runs along the ${level} edge to the ${last}.` : `Number ${i + 1}, counted from the ${first} side.`,
        ),
      );
    }
  }
}

const overlayInfo = (o: Overlay): Info => {
  const base = OVERLAY_INFO[o.type];
  return o.type !== 'canton' && o.region !== undefined
    ? info(`${base.term} in the canton`, base.explanation)
    : o.type === 'hoist-band' && o.serration
      ? info('Serrated hoist band', 'An upright bar at the pole with a zigzag edge.')
      : base;
};

/** Every selectable part of any document, in paint order. The one source of part names. */
export function listParts(doc: FlagDoc): Part[] {
  const parts: Part[] = [];
  const out = new Set(doc.overlays.filter((o) => o.hidden).map((o) => o.id));
  const add = (layerId: string, kind: PartKind, { term, explanation }: Info, ref: number, hidden = false) =>
    parts.push({ layerId, kind, term, explanation, hex: doc.palette[ref]!, ...(hidden ? { hidden: true } : {}) });

  const names = fieldInfo(doc.field);
  const edged = isEdgedTriband(doc.field);
  doc.field.colors.forEach((ref, i) => add(`field.${i}`, edged && i % 2 ? 'fimbriation' : 'field', names[i]!, ref));
  for (const o of doc.overlays) {
    const name = overlayInfo(o);
    const hidden = out.has(o.id) || (o.type !== 'canton' && o.region !== undefined && out.has(o.region));
    if (o.fimbriation) {
      const edging = info(`${name.term} fimbriation`, 'A thin edging in another color.');
      add(`${o.id}.fimbriation`, 'fimbriation', edging, o.fimbriation.color, hidden);
    }
    add(o.id, 'overlay', name, o.color, hidden);
  }
  for (const c of doc.charges) {
    const def = getCharge(c.charge)!;
    c.colors.forEach((ref, i) => {
      const slot = c.colors.length > 1 ? info(`${def.term}: ${def.slots[i]!.name.toLowerCase()}`, def.explanation) : def;
      add(i ? `${c.id}.${i}` : c.id, 'charge', slot, ref, c.hidden);
    });
  }

  // Number repeated terms ("Saltire", "Saltire 2") so that every name is distinct.
  const seen = new Map<string, number>();
  return parts.map((p) => {
    const n = (seen.get(p.term) ?? 0) + 1;
    seen.set(p.term, n);
    return n > 1 ? { ...p, term: `${p.term} ${n}` } : p;
  });
}
