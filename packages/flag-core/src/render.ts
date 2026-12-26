import { withoutHidden } from './edit';
import { getCharge } from './charges';
import { fieldPaths, flagBox, overlayBox, overlayPath } from './geometry';
import { num, transformPath, type Pt } from './path';
import type { Charge, FlagDoc } from './schema';

export type ShapeRole = 'field' | 'overlay' | 'fimbriation' | 'charge';

export interface Shape {
  /** The selectable part this shape belongs to. Unique within one flag. See `listParts`. */
  layerId: string;
  /** SVG path data in shape coordinates (absolute M, L, C, Z only). */
  d: string;
  /** Hex color, #RRGGBB. */
  fill: string;
  role: ShapeRole;
}

/**
 * Neighboring field parts share an edge, and antialiasing can let a hairline show between them.
 * Stroke field shapes in their own fill color with this width to close it.
 */
export const SEAM_STROKE = 0.4;

/** Center and rotation of every copy in a charge group, in shape coordinates. */
export function chargePlacements(charge: Charge, box: { w: number; h: number }): Array<{ x: number; y: number; rotation: number }> {
  const cx = charge.x * box.w;
  const cy = charge.y * box.h;
  const a = charge.arrangement;
  const { rotation } = charge;
  const around = (deg: number, radius: number, orient: 'upright' | 'outward') => {
    const t = (deg * Math.PI) / 180;
    return {
      x: cx + radius * box.h * Math.sin(t),
      y: cy - radius * box.h * Math.cos(t),
      rotation: rotation + (orient === 'outward' ? deg : 0),
    };
  };
  switch (a.type) {
    case 'single':
      return [{ x: cx, y: cy, rotation }];
    case 'row': {
      const t = (a.angle * Math.PI) / 180;
      return Array.from({ length: a.count }, (_, i) => {
        const along = (i - (a.count - 1) / 2) * a.spacing * box.h;
        return { x: cx + along * Math.cos(t), y: cy + along * Math.sin(t), rotation };
      });
    }
    case 'ring':
      return Array.from({ length: a.count }, (_, i) => around(a.start + (i * 360) / a.count, a.radius, a.orient));
    case 'arc':
      return Array.from({ length: a.count }, (_, i) =>
        around(a.from + (i * (a.to - a.from)) / (a.count - 1), a.radius, a.orient),
      );
  }
}

function chargeShapes(doc: FlagDoc, charge: Charge): Shape[] {
  const def = getCharge(charge.charge);
  if (!def) return [];
  const box = flagBox(doc);
  const size = charge.size * box.h;
  const placements = chargePlacements(charge, box);
  const place = (d: string) =>
    placements
      .map(({ x, y, rotation }) => {
        const t = (rotation * Math.PI) / 180;
        const [cos, sin] = [Math.cos(t) * size, Math.sin(t) * size];
        return transformPath(d, (px, py): Pt => [x + px * cos - py * sin, y + px * sin + py * cos]);
      })
      .join('');
  const shape = (layerId: string, d: string, color: number): Shape => ({
    layerId,
    d: place(d),
    fill: doc.palette[color]!,
    role: 'charge',
  });
  const [first, second] = charge.colors;
  if (second === undefined) return [shape(charge.id, def.slots.map((s) => s.d).join(''), first!)];
  return [shape(charge.id, def.slots[0]!.d, first!), shape(`${charge.id}.1`, def.slots[1]!.d, second)];
}

/** The flag as a flat list of filled shapes in paint order. One shape per selectable part. */
export function shapes(doc: FlagDoc): Shape[] {
  doc = withoutHidden(doc);
  const box = flagBox(doc);
  const color = (ref: number) => doc.palette[ref]!;
  const out: Shape[] = fieldPaths(doc.field, box).map((d, i) => ({
    layerId: `field.${i}`,
    d,
    fill: color(doc.field.colors[i]!),
    role: 'field',
  }));
  for (const o of doc.overlays) {
    const region = overlayBox(doc, o);
    if (o.fimbriation) {
      out.push({
        layerId: `${o.id}.fimbriation`,
        d: overlayPath(o, region, o.fimbriation.width * region.h),
        fill: color(o.fimbriation.color),
        role: 'fimbriation',
      });
    }
    out.push({ layerId: o.id, d: overlayPath(o, region), fill: color(o.color), role: 'overlay' });
  }
  for (const c of doc.charges) out.push(...chargeShapes(doc, c));
  return out;
}

export interface RenderOptions {
  /** Pixel width. The height follows from the ratio. Omit for an SVG that scales to its container. */
  width?: number;
  /** Accessible name. Defaults to the flag's name; without either the image is marked decorative. */
  title?: string;
}

const escapeXml = (s: string): string =>
  s
    // Characters XML 1.0 does not allow at all.
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** The flag as a standalone SVG document. Pure: the same input always gives the same string. */
export function render(doc: FlagDoc, options: RenderOptions = {}): string {
  const { w, h } = flagBox(doc);
  const title = escapeXml(options.title ?? doc.name).trim();
  const size = options.width === undefined ? '' : ` width="${num(options.width)}" height="${num((options.width * h) / w)}"`;
  const label = title ? ` role="img" aria-label="${title}"` : ' aria-hidden="true"';
  const paths = shapes(doc).map((s) => {
    const seam = s.role === 'field' ? ` stroke="${s.fill}" stroke-width="${SEAM_STROKE}"` : '';
    return `<path data-layer="${s.layerId}" d="${s.d}" fill="${s.fill}"${seam}/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${num(w)} ${num(h)}"${size}${label}>${title ? `<title>${title}</title>` : ''}${paths.join('')}</svg>`;
}
