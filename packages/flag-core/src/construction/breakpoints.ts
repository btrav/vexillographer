import { getCharge } from '../charges';
import { FLAG_HEIGHT, flagBox, overlayBox, rayEdges } from '../geometry';
import { listParts, OVERLAY_INFO } from '../parts';
import { chargePlacements } from '../render';
import type { Charge, FlagDoc } from '../schema';

/** A length that is not measured along an edge, such as the thickness of a saltire's arms. */
export interface Thickness {
  text: (size: string) => string;
  size: number;
}

export interface Breakpoints {
  /** Sorted, in flag heights, including both edges of the flag. */
  xs: number[];
  ys: number[];
  thicknesses: Thickness[];
}

/** Points closer than this (in flag heights) count as one; the first one added wins. */
const MERGE = 0.003;
/** More charge groups than this are measured as one block. */
const MAX_SEPARATE_CHARGES = 3;

/** Sort, drop points outside the flag, and merge those that would coincide on the drawing. */
function tidy(points: number[], max: number): number[] {
  const kept = [0, max];
  for (const p of points) {
    if (p > 0 && p < max && kept.every((k) => Math.abs(k - p) > MERGE)) kept.push(p);
  }
  return kept.sort((a, b) => a - b);
}

/** Every measurement a sheet needs, in flag heights. */
export function breakpoints(doc: FlagDoc): Breakpoints {
  const w = flagBox(doc).w / FLAG_HEIGHT;
  const xs: number[] = [];
  const ys: number[] = [];
  const thicknesses: Thickness[] = [];
  const grid = (into: number[], size: number, count: number) => {
    for (let i = 1; i < count; i++) into.push((size * i) / count);
  };
  /** Both edges of a band, and of its edging. */
  const band = (into: number[], center: number, half: number, edge: number) => {
    into.push(center - half, center + half);
    if (edge) into.push(center - half - edge, center + half + edge);
  };

  const { field } = doc;
  switch (field.type) {
    case 'plain':
    case 'diagonal':
      break;
    case 'stripes': {
      const weights = field.weights ?? Array.from({ length: field.count }, () => 1);
      const total = weights.reduce((a, b) => a + b, 0);
      const [into, size] = field.orientation === 'vertical' ? [xs, w] : [ys, 1];
      let sum = 0;
      for (const weight of weights.slice(0, -1)) into.push(((sum += weight) / total) * size);
      // Measured to the middle of each wavy edge.
      if (field.wave) {
        const { count, depth } = field.wave;
        thicknesses.push({ size: depth, text: (s) => `Wavy edges: ${count === 1 ? 'one wave' : `${count} waves`} from side to side, ${s} from crest to trough.` });
      }
      break;
    }
    case 'checky':
      grid(xs, w, field.columns);
      grid(ys, 1, field.rows);
      break;
    case 'corner-rays': {
      // Where each ray meets the edges of the flag.
      const [fly, upper] = [field.corner.endsWith('fly'), field.corner.startsWith('upper')];
      for (const s of rayEdges(field).slice(1, -1)) {
        if (s < 1) xs.push(fly ? w - s * w : s * w);
        else ys.push(upper ? 2 - s : s - 1);
      }
      break;
    }
    case 'quartered':
    case 'per-saltire':
    case 'gyronny':
      xs.push(w / 2);
      ys.push(0.5);
  }

  const names = new Map(listParts(doc).map((p) => [p.layerId, p.term]));
  for (const o of doc.overlays) {
    const box = overlayBox(doc, o);
    const [bw, bh] = [box.w / FLAG_HEIGHT, box.h / FLAG_HEIGHT];
    const edge = (o.fimbriation?.width ?? 0) * bh;
    const term = names.get(o.id) ?? OVERLAY_INFO[o.type].term;
    const thick = (what: string, size: number) => thicknesses.push({ size, text: (s) => `${term}: ${what} ${s} thick.` });
    /** Set for shapes with slanted sides, whose edging does not line up with the flag's edges. */
    const slantedEdge = () => {
      if (edge) thick('edging', edge);
    };

    switch (o.type) {
      case 'canton':
        xs.push(o.w * bw, ...(edge ? [o.w * bw + edge] : []));
        ys.push(o.h * bh, ...(edge ? [o.h * bh + edge] : []));
        break;
      case 'cross':
      case 'nordic-cross':
        band(xs, (o.type === 'cross' ? 0.5 : o.x) * bw, (o.width * bh) / 2, edge);
        band(ys, bh / 2, (o.width * bh) / 2, edge);
        break;
      case 'saltire':
      case 'bend': {
        // Where the band's sides meet the edges of the flag, next to the corners.
        const offset = o.type === 'saltire' && o.offset;
        const t = ((o.width * bh) / (offset ? 1 : 2)) * Math.hypot(bw, bh);
        xs.push(t / bh, bw - t / bh);
        ys.push(t / bw, bh - t / bw);
        if (offset) thicknesses.push({ size: o.width * bh, text: (s) => `${term}: arms ${s} thick, each set to one side of its diagonal.` });
        else thick(o.type === 'bend' ? 'band' : 'arms', o.width * bh);
        slantedEdge();
        break;
      }
      case 'pall':
        xs.push(o.x * bw);
        band(ys, bh / 2, (o.width * bh) / 2, edge);
        thick('arms', o.width * bh);
        break;
      case 'hoist-trapezoid':
        xs.push(o.depth * bw);
        for (const side of [o.base, o.end]) ys.push((bh * (1 - side)) / 2, (bh * (1 + side)) / 2);
        slantedEdge();
        break;
      case 'hoist-triangle':
      case 'pile':
      case 'chevron': {
        const from = o.type === 'hoist-triangle' ? 'hoist' : o.from;
        const level = from === 'hoist' || from === 'fly';
        const [along, across] = level ? [xs, ys] : [ys, xs];
        const [length, breadth] = level ? [bw, bh] : [bh, bw];
        const reach = (o.type === 'pile' ? o.length : o.depth) * length;
        const at = (u: number) => (from === 'fly' || from === 'bottom' ? length - u : u);
        along.push(at(reach));
        // With no gap beside the base, the height of the point is worth a mark.
        if (o.type === 'chevron' || o.base === 1) across.push(breadth / 2);
        if (o.type === 'chevron') {
          along.push(at(reach - (o.width * bh * Math.hypot(reach, breadth / 2)) / (breadth / 2)));
          thick('band', o.width * bh);
        } else {
          across.push((breadth * (1 - o.base)) / 2, (breadth * (1 + o.base)) / 2);
        }
        slantedEdge();
        break;
      }
      case 'border': {
        const t = o.width * bh;
        for (const inset of edge ? [t, t + edge] : [t]) {
          xs.push(inset, bw - inset);
          ys.push(inset, bh - inset);
        }
        break;
      }
      case 'hoist-band':
        xs.push(o.width * bw);
        if (o.serration) {
          xs.push((o.width - o.serration.depth) * bw);
          grid(ys, bh, o.serration.teeth);
          slantedEdge();
        } else if (edge) xs.push(o.width * bw + edge);
        break;
      case 'lozenge':
        xs.push(bw / 2, (bw * (1 - o.w)) / 2, (bw * (1 + o.w)) / 2);
        ys.push(bh / 2, (bh * (1 - o.h)) / 2, (bh * (1 + o.h)) / 2);
        slantedEdge();
        break;
      case 'fess':
        band(ys, o.y * bh, (o.width * bh) / 2, edge);
        break;
      case 'pale':
        band(xs, o.x * bw, (o.width * bw) / 2, edge);
    }
  }

  // Charges are measured by the circle or square they fill, not by the tips of each star.
  const extent = (charges: readonly Charge[]) => {
    const copies = charges.flatMap((c) => chargePlacements(c, { w, h: 1 }).map((p) => ({ ...p, half: c.size / 2 })));
    xs.push(Math.min(...copies.map((p) => p.x - p.half)), Math.max(...copies.map((p) => p.x + p.half)));
    ys.push(Math.min(...copies.map((p) => p.y - p.half)), Math.max(...copies.map((p) => p.y + p.half)));
  };
  if (doc.charges.length > MAX_SEPARATE_CHARGES) extent(doc.charges);
  else doc.charges.forEach((c) => extent([c]));

  // One line per kind and size of charge.
  const kinds = new Map<string, { term: string; size: number; count: number }>();
  for (const c of doc.charges) {
    const key = `${c.charge} ${c.size}`;
    const kind = kinds.get(key) ?? { term: getCharge(c.charge)!.term, size: c.size, count: 0 };
    kind.count += c.arrangement.type === 'single' ? 1 : c.arrangement.count;
    kinds.set(key, kind);
  }
  for (const { term, size, count } of kinds.values()) {
    thicknesses.push({ size, text: (s) => (count > 1 ? `${term}, ${count} times: each ${s} across.` : `${term}: ${s} across.`) });
  }

  return { xs: tidy(xs, w), ys: tidy(ys, 1), thicknesses };
}
