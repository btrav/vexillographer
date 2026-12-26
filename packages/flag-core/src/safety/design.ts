import { withoutHidden } from '../edit';
import { flagBox } from '../geometry';
import { hexToOklab } from '../palette';
import { chargePlacements, shapes } from '../render';
import type { FlagDoc, Overlay } from '../schema';
import { BLOCKLIST, tone, type BlockedDesign, type Tone } from './blocklist';
import { hasHookedCross } from './hookedCross';
import { contains, rasterize, type Raster } from './raster';

/** Coarse on purpose: small differences in proportion should not matter. */
const GRID = { w: 72, h: 48 };
/** Shades closer than this (OKLab) are taken for one color. */
const SAME_SHADE = 0.06;
/** Share of the refs' repeated charges that must be present. */
const ENOUGH = 0.55;

/** A toothed or spoked wheel does the work of a ring around a cross. */
const chargeKind = (id: string): string => (id.startsWith('star-') ? 'star' : id === 'cog' || id === 'wheel' ? 'ring' : id);
const overlayKind = (o: Overlay): string => {
  const kind = o.type === 'nordic-cross' ? 'cross' : o.type;
  return 'region' in o && o.region ? `canton/${kind}` : kind;
};

/** What the flag is built of: how many of each overlay, and of each charge by what it sits on ("star@saltire"). */
function structure(doc: FlagDoc): Map<string, { count: number; fill: string }> {
  const out = new Map<string, { count: number; fill: string }>();
  const add = (token: string, fill: string) => {
    const seen = out.get(token);
    if (seen) seen.count++;
    else out.set(token, { count: 1, fill });
  };
  const kinds = new Map<string, string>();
  for (const o of doc.overlays) {
    kinds.set(o.id, overlayKind(o)).set(`${o.id}.fimbriation`, overlayKind(o));
    add(overlayKind(o), doc.palette[o.color]!);
  }
  const all = shapes(doc);
  const box = flagBox(doc);
  for (const c of doc.charges) {
    const kind = chargeKind(c.charge);
    kinds.set(c.id, kind).set(`${c.id}.1`, kind);
    const beneath = all.slice(0, all.findIndex((s) => s.layerId === c.id)).reverse();
    for (const p of chargePlacements(c, box)) {
      // Overlapping symbols of one kind still sit on whatever is beneath them all.
      const under = beneath.find((s) => kinds.get(s.layerId) !== kind && contains(s, p.x, p.y));
      add(`${kind}@${(under && kinds.get(under.layerId)) ?? 'field'}`, doc.palette[c.colors[0]!]!);
    }
  }
  return out;
}

/** Give near-identical shades one index. */
function mergeShades(r: Raster): Raster {
  const labs = r.colors.map(hexToOklab);
  const first = labs.map((a) => labs.findIndex((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < SAME_SHADE));
  return { ...r, cells: r.cells.map((c) => first[c]!) };
}

/** The grid as is, mirrored, upside down, and both. */
const orientations = ({ w, h, cells }: Raster): Uint8Array[] =>
  [[false, false], [true, false], [false, true], [true, true]].map(([mirror, flip]) =>
    cells.map((_, i) => {
      const x = i % w;
      const y = (i - x) / w;
      return cells[(flip ? h - 1 - y : y) * w + (mirror ? w - 1 - x : x)]!;
    }),
  );

/** For each area the entry names, the color of the flag that covers it best. Null when one does not fit. */
function matchAreas(ref: Raster, refPalette: readonly string[], cells: Uint8Array, areas: BlockedDesign['areas']): Record<number, number> | null {
  // How many cells have ref color r and flag color c, with totals of each.
  const N = 256;
  const both = new Uint16Array(ref.colors.length * N);
  const theirs = new Uint16Array(ref.colors.length);
  const mine = new Uint16Array(N);
  for (let i = 0; i < cells.length; i++) {
    const [r, c] = [ref.cells[i]!, cells[i]!];
    both[r * N + c]!++;
    theirs[r]!++;
    mine[c]!++;
  }
  const found: Record<number, number> = {};
  const used = new Set<number>();
  for (const [index, least] of Object.entries(areas)) {
    const r = ref.colors.indexOf(refPalette[Number(index)]!);
    let best = -1;
    let overlap = 0;
    for (let c = 0; c < N; c++) {
      const n = both[r * N + c]!;
      if (!n) continue;
      const iou = n / (theirs[r]! + mine[c]! - n);
      if (iou > overlap) [best, overlap] = [c, iou];
    }
    if (overlap < least || used.has(best)) return null;
    used.add(best);
    found[Number(index)] = best;
  }
  return found;
}

/** What each entry's refs need, worked out on first use. */
let needs: Array<Array<Array<[token: string, least: number]>>> | undefined;
const refNeeds = () =>
  (needs ??= BLOCKLIST.map((entry) =>
    entry.refs.map((ref) => [...structure(ref)].map(([token, { count }]): [string, number] => [token, count * ENOUGH])),
  ));

/** Painted refs for the ratio last asked about. While one flag is edited the ratio rarely changes. */
let painted: { ratio: number; refs: Map<FlagDoc, Raster> } | undefined;
function paintRef(ref: FlagDoc, ratio: FlagDoc['ratio']): Raster {
  const aspect = ratio.w / ratio.h;
  if (painted?.ratio !== aspect) painted = { ratio: aspect, refs: new Map() };
  let raster = painted.refs.get(ref);
  if (!raster) painted.refs.set(ref, (raster = rasterize({ ...ref, ratio }, GRID.w, GRID.h)));
  return raster;
}

/** Which entry a flag matches, or null. Internal: for tests and maintenance, never for the interface. */
export function findBlocked(doc: FlagDoc): string | null {
  doc = withoutHidden(doc);
  if (hasHookedCross(doc)) return 'hooked-cross';
  const parts = structure(doc);
  let grid: Raster | undefined;
  let turned: Uint8Array[] = [];
  for (const [e, entry] of BLOCKLIST.entries()) {
    for (const [r, base] of entry.refs.entries()) {
      const fits = refNeeds()[e]![r]!.every(([token, least]) => (parts.get(token)?.count ?? 0) >= least);
      if (!fits) continue;
      if (!grid) {
        grid = mergeShades(rasterize(doc, GRID.w, GRID.h));
        turned = orientations(grid);
      }
      const ref = paintRef(base, doc.ratio);
      for (const cells of turned) {
        const found = matchAreas(ref, base.palette, cells, entry.areas);
        if (!found) continue;
        const tones: Record<number, Tone> = {};
        for (const [k, c] of Object.entries(found)) tones[Number(k)] = tone(grid.colors[c]!);
        if (entry.small) tones[entry.small.color] = tone(parts.get(entry.small.token)!.fill);
        if (entry.colors(tones)) return entry.id;
      }
    }
  }
  return null;
}

/**
 * Whether a flag is too close to a blocked design to get a share card. Deliberately says nothing about
 * which one. Accepts any valid document.
 */
export const checkDesign = (doc: FlagDoc): { blocked: boolean } => ({ blocked: findBlocked(doc) !== null });
