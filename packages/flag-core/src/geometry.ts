import { clip, num, polygon, rect, type Box, type Pt } from './path';
import type { Field, FlagDoc, Overlay } from './schema';

/** Every flag is this tall in shape coordinates; the width follows from the ratio. */
export const FLAG_HEIGHT = 200;

/** The flag's rectangle in shape coordinates. A 2:3 flag is 300 by 200. */
export const flagBox = (doc: Pick<FlagDoc, 'ratio'>): Box => ({
  x: 0,
  y: 0,
  w: (FLAG_HEIGHT * doc.ratio.w) / doc.ratio.h,
  h: FLAG_HEIGHT,
});

/** One path per color of the field, in the order of `field.colors`. */
export function fieldPaths(field: Field, { w, h }: Box): string[] {
  switch (field.type) {
    case 'plain':
      return [rect(0, 0, w, h)];
    case 'stripes': {
      const weights = field.weights ?? Array.from({ length: field.count }, () => 1);
      const total = weights.reduce((a, b) => a + b, 0);
      if (field.wave) return wavyStripes(field, weights, w, h);
      const paths = field.colors.map(() => '');
      let sum = 0;
      weights.forEach((weight, i) => {
        const a = sum / total;
        sum += weight;
        const size = sum / total - a;
        paths[i % paths.length] +=
          field.orientation === 'vertical' ? rect(a * w, 0, size * w, h) : rect(0, a * h, w, size * h);
      });
      return paths;
    }
    case 'quartered':
      return [rect(0, 0, w / 2, h / 2), rect(w / 2, 0, w / 2, h / 2), rect(0, h / 2, w / 2, h / 2), rect(w / 2, h / 2, w / 2, h / 2)];
    case 'per-saltire': {
      const c: Pt = [w / 2, h / 2];
      const [tl, tr, br, bl]: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]] as Pt[];
      return [
        [tl!, tr!, c],
        [tl!, c, bl!],
        [bl!, c, br!],
        [tr!, br!, c],
      ].map(polygon);
    }
    case 'diagonal':
      return field.direction === 'bend'
        ? [polygon([[0, 0], [w, 0], [w, h]]), polygon([[0, 0], [w, h], [0, h]])]
        : [polygon([[0, 0], [w, 0], [0, h]]), polygon([[w, 0], [w, h], [0, h]])];
    case 'checky': {
      const paths = ['', ''];
      const cw = w / field.columns;
      const ch = h / field.rows;
      for (let r = 0; r < field.rows; r++) {
        for (let c = 0; c < field.columns; c++) paths[(r + c) % 2] += rect(c * cw, r * ch, cw, ch);
      }
      return paths;
    }
    case 'gyronny': {
      // Angles are taken in a square that is then stretched to the flag, so that the diagonal
      // lines of the classic eight-part form run exactly into the corners at any ratio.
      const at = (deg: number): Pt => {
        const a = (deg * Math.PI) / 180;
        const m = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
        return [(w / 2) * (1 + Math.sin(a) / m), (h / 2) * (1 - Math.cos(a) / m)];
      };
      const paths = ['', ''];
      const step = 360 / field.rays;
      for (let k = 0; k < field.rays; k++) {
        const from = k * step;
        const to = from + step;
        const corners = [45, 135, 225, 315].filter((c) => c > from + 1e-9 && c < to - 1e-9);
        paths[k % 2] += polygon([[w / 2, h / 2], at(from), ...corners.map(at), at(to)]);
      }
      return paths;
    }
    case 'corner-rays': {
      const upper = field.corner.startsWith('upper');
      const fly = field.corner.endsWith('fly');
      // Worked out for the lower hoist, then turned to face the other way.
      const turn = ([x, y]: Pt): Pt => [fly ? w - x : x, upper ? h - y : y];
      // 0 to 1 runs along the far level edge, 1 to 2 down the far upright one.
      const at = (s: number): Pt => (s <= 1 ? [s * w, 0] : [w, (s - 1) * h]);
      const edges = rayEdges(field);
      return edges.slice(1).map((to, i) => {
        const from = edges[i]!;
        const corner: Pt[] = from < 1 && to > 1 ? [at(1)] : [];
        return polygon(([[0, h], at(from), ...corner, at(to)] as Pt[]).map(turn));
      });
    }
  }
}

type StripesField = Extract<Field, { type: 'stripes' }>;

/**
 * Where the rays of a corner-rays field meet the edges of the flag. 0 to 1 is the way along the far
 * level edge, 1 to 2 the way along the far upright one.
 */
export function rayEdges(field: Extract<Field, { type: 'corner-rays' }>): number[] {
  const weights = field.weights ?? field.colors.map(() => 1);
  const total = weights.reduce((a, b) => a + b, 0);
  let sum = 0;
  return [0, ...weights.map((weight, i) => (i === weights.length - 1 ? 2 : (2 * (sum += weight)) / total))];
}

/**
 * Stripes whose shared edges are waves, all in step. The swing is the same on every edge, and small
 * enough that the outermost ones stay inside the flag.
 */
function wavyStripes(field: StripesField, weights: readonly number[], w: number, h: number): string[] {
  const upright = field.orientation === 'vertical';
  const [length, breadth] = upright ? [h, w] : [w, h];
  const total = weights.reduce((a, b) => a + b, 0);
  let sum = 0;
  const lines = [0, ...weights.map((weight) => ((sum += weight) / total) * breadth)];
  const swing = Math.min((field.wave!.depth * h) / 2, lines[1]!, breadth - lines.at(-2)!);
  const pt = (along: number, across: number) => (upright ? `${num(across)} ${num(along)}` : `${num(along)} ${num(across)}`);

  // Half waves from crest to trough. These control points keep a cubic within 0.1% of a sine.
  const halves = field.wave!.count * 2;
  const step = length / halves;
  const lean = 0.3642 * step;
  const height = (line: number, k: number) => lines[line]! + (k % 2 ? swing : -swing);
  const edge = (line: number, back: boolean): { start: string; curve: string } => {
    const outer = line === 0 || line === lines.length - 1;
    const [first, last] = back ? [halves, 0] : [0, halves];
    if (outer) return { start: pt(first * step, lines[line]!), curve: `L${pt(last * step, lines[line]!)}` };
    let curve = '';
    for (let i = 0; i < halves; i++) {
      const [a, b] = back ? [halves - i, halves - i - 1] : [i, i + 1];
      const lead = back ? -lean : lean;
      curve += `C${pt(a * step + lead, height(line, a))} ${pt(b * step - lead, height(line, b))} ${pt(b * step, height(line, b))}`;
    }
    return { start: pt(first * step, height(line, first)), curve };
  };
  const paths = field.colors.map(() => '');
  weights.forEach((_, i) => {
    const [near, far] = [edge(i, false), edge(i + 1, true)];
    paths[i % paths.length] += `M${near.start}${near.curve}L${far.start}${far.curve}Z`;
  });
  return paths;
}

type Side = 'hoist' | 'fly' | 'top' | 'bottom';

/** Map (u: distance from the side, v: position along it) to coordinates. */
const fromSide = (side: Side, b: Box): { u: number; v: number; at: (u: number, v: number) => Pt } => {
  switch (side) {
    case 'hoist':
      return { u: b.w, v: b.h, at: (u, v) => [b.x + u, b.y + v] };
    case 'fly':
      return { u: b.w, v: b.h, at: (u, v) => [b.x + b.w - u, b.y + v] };
    case 'top':
      return { u: b.h, v: b.w, at: (u, v) => [b.x + v, b.y + u] };
    case 'bottom':
      return { u: b.h, v: b.w, at: (u, v) => [b.x + v, b.y + b.h - u] };
  }
};

/** Triangle standing on one side, its slanted edges moved outward by `grow`. */
function wedge(side: Side, base: number, length: number, box: Box, grow: number): string {
  const { u, v, at } = fromSide(side, box);
  const half = (base * v) / 2;
  const reach = length * u;
  const slant = Math.hypot(half, reach);
  const spread = half + (grow * slant) / reach;
  const tip = reach + (grow * slant) / half;
  return polygon(clip([at(0, v / 2 - spread), at(tip, v / 2), at(0, v / 2 + spread)], box));
}

function crossPath(b: Box, cx: number, half: number): string {
  const [x0, x1, y0, y1] = [b.x, b.x + b.w, b.y, b.y + b.h];
  const cy = b.y + b.h / 2;
  return polygon(
    clip(
      [
        [cx - half, y0], [cx + half, y0], [cx + half, cy - half], [x1, cy - half], [x1, cy + half], [cx + half, cy + half],
        [cx + half, y1], [cx - half, y1], [cx - half, cy + half], [x0, cy + half], [x0, cy - half], [cx - half, cy - half],
      ],
      b,
    ),
  );
}

/**
 * Outline of an overlay as one path. `grow` moves every edge outward (in shape units) while
 * staying inside the box; that is how fimbriation is drawn: the grown outline, underneath.
 */
export function overlayPath(o: Overlay, b: Box, grow = 0): string {
  const right = b.x + b.w;
  const bottom = b.y + b.h;
  const midX = b.x + b.w / 2;
  const midY = b.y + b.h / 2;
  const clippedRect = (x0: number, y0: number, x1: number, y1: number) =>
    polygon(clip([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], b));

  switch (o.type) {
    case 'canton':
      return clippedRect(b.x, b.y, b.x + o.w * b.w + grow, b.y + o.h * b.h + grow);
    case 'cross':
      return crossPath(b, midX, (o.width * b.h) / 2 + grow);
    case 'nordic-cross':
      return crossPath(b, b.x + o.x * b.w, (o.width * b.h) / 2 + grow);
    case 'saltire': {
      const diagonal = Math.hypot(b.w, b.h);
      if (o.offset && grow === 0) {
        // Each arm runs from its diagonal to a full width beyond it, counterclockwise around the center.
        const dx = Math.min((o.width * b.h * diagonal) / b.h, b.w);
        const dy = Math.min((o.width * b.h * diagonal) / b.w, b.h);
        const [qx, qy] = [dx / 2, dy / 2];
        return polygon([
          [b.x, b.y], [b.x, b.y + dy], [midX - qx, midY + qy],
          [b.x, bottom], [b.x + dx, bottom], [midX + qx, midY + qy],
          [right, bottom], [right, bottom - dy], [midX + qx, midY - qy],
          [right, b.y], [right - dx, b.y], [midX - qx, midY - qy],
        ]);
      }
      const t = (o.width * b.h) / 2 + grow;
      // Where the band edges meet the top (dx) and side (dy), and the depth of the four notches.
      const dx = Math.min((t * diagonal) / b.h, b.w / 2);
      const dy = Math.min((t * diagonal) / b.w, b.h / 2);
      const ny = ((b.w / 2 - dx) * b.h) / b.w;
      const nx = ((b.h / 2 - dy) * b.w) / b.h;
      return polygon([
        [b.x, b.y], [b.x + dx, b.y], [midX, b.y + ny], [right - dx, b.y], [right, b.y], [right, b.y + dy],
        [right - nx, midY], [right, bottom - dy], [right, bottom], [right - dx, bottom], [midX, bottom - ny],
        [b.x + dx, bottom], [b.x, bottom], [b.x, bottom - dy], [b.x + nx, midY], [b.x, b.y + dy],
      ]);
    }
    case 'pall': {
      const t = (o.width * b.h) / 2 + grow;
      const jx = o.x * b.w;
      const jy = b.h / 2;
      const arm = Math.hypot(jx, jy);
      const dx = (t * arm) / jy;
      const dy = (t * arm) / jx;
      const outer = dx + ((jy - t) * jx) / jy;
      const inner = ((jy - dy) * jx) / jy;
      const notch: Pt[] = inner > 0 ? [[b.x, bottom - dy], [b.x + inner, midY], [b.x, b.y + dy]] : [];
      return polygon(
        clip(
          [
            [b.x, b.y], [b.x + dx, b.y], [b.x + outer, midY - t], [right, midY - t], [right, midY + t],
            [b.x + outer, midY + t], [b.x + dx, bottom], [b.x, bottom], ...notch,
          ],
          b,
        ),
      );
    }
    case 'hoist-triangle':
      return wedge('hoist', o.base, o.depth, b, grow);
    case 'hoist-trapezoid': {
      const depth = o.depth * b.w;
      const [near, far] = [(o.base * b.h) / 2, (o.end * b.h) / 2];
      const outward = (grow * Math.hypot(depth, near - far)) / depth;
      /** Half the height at a distance from the hoist. */
      const half = (x: number) => near + ((far - near) * x) / depth + outward;
      let reach = depth + grow;
      // A wide edging around a narrow end runs to a point first.
      if (half(reach) < 0) reach = (depth * (near + outward)) / (near - far);
      const [h0, h1] = [half(0), Math.max(0, half(reach))];
      return polygon(clip([[b.x, midY - h0], [b.x + reach, midY - h1], [b.x + reach, midY + h1], [b.x, midY + h0]], b));
    }
    case 'pile':
      return wedge(o.from, o.base, o.length, b, grow);
    case 'chevron': {
      const { u, v, at } = fromSide(o.from, b);
      const reach = o.depth * u;
      const half = v / 2;
      const slant = Math.hypot(reach, half);
      const inset = o.width * b.h + grow;
      const outV = (grow * slant) / reach;
      const inV = (inset * slant) / reach;
      const tip = reach + (grow * slant) / half;
      const notch = reach - (inset * slant) / half;
      const inner = notch > 0 ? [at(0, v - inV), at(notch, half), at(0, inV)] : [];
      return polygon(clip([at(0, -outV), at(tip, half), at(0, v + outV), ...inner], b));
    }
    case 'bend': {
      const t = (o.width * b.h) / 2 + grow;
      const down = o.direction === 'bend' ? 1 : -1;
      const length = Math.hypot(b.w, b.h);
      const [ux, uy] = [b.w / length, (down * b.h) / length];
      const p = (along: number, across: number): Pt => [midX + ux * along - uy * across, midY + uy * along + ux * across];
      return polygon(clip([p(-length, -t), p(length, -t), p(length, t), p(-length, t)], b));
    }
    case 'border': {
      const t = o.width * b.h + grow;
      // The hole runs the other way around, so the default fill rule leaves it open.
      const hole = polygon([[b.x + t, b.y + t], [b.x + t, bottom - t], [right - t, bottom - t], [right - t, b.y + t]]);
      return rect(b.x, b.y, b.w, b.h) + (t < Math.min(b.w, b.h) / 2 ? hole : '');
    }
    case 'hoist-band': {
      const tip = b.x + o.width * b.w;
      if (!o.serration) return clippedRect(b.x, b.y, tip + grow, bottom);
      const { teeth } = o.serration;
      const depth = o.serration.depth * b.w;
      const pitch = b.h / teeth;
      const shift = grow * Math.hypot(1, depth / (pitch / 2));
      const pts: Pt[] = [[b.x, b.y]];
      for (let i = 0; i < teeth; i++) {
        pts.push([tip - depth + shift, b.y + i * pitch], [tip + shift, b.y + (i + 0.5) * pitch]);
      }
      pts.push([tip - depth + shift, bottom], [b.x, bottom]);
      return polygon(clip(pts, b));
    }
    case 'lozenge': {
      const rx = (o.w * b.w) / 2;
      const ry = (o.h * b.h) / 2;
      const k = 1 + (grow * Math.hypot(rx, ry)) / (rx * ry);
      return polygon(clip([[midX, midY - ry * k], [midX + rx * k, midY], [midX, midY + ry * k], [midX - rx * k, midY]], b));
    }
    case 'fess': {
      const [c, t] = [b.y + o.y * b.h, (o.width * b.h) / 2 + grow];
      return clippedRect(b.x, c - t, right, c + t);
    }
    case 'pale': {
      const [c, t] = [b.x + o.x * b.w, (o.width * b.w) / 2 + grow];
      return clippedRect(c - t, b.y, c + t, bottom);
    }
  }
}

/** The box an overlay is drawn in: its canton if it names one, otherwise the whole flag. */
export function overlayBox(doc: FlagDoc, o: Overlay): Box {
  const flag = flagBox(doc);
  if (o.type === 'canton' || o.region === undefined) return flag;
  const canton = doc.overlays.find((c) => c.id === o.region);
  return canton?.type === 'canton' ? { x: 0, y: 0, w: canton.w * flag.w, h: canton.h * flag.h } : flag;
}
