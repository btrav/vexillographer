import { normalizePalette, withoutHidden } from '../edit';
import { hexToOklab, PALETTE } from '../palette';
import { listParts } from '../parts';
import type { FlagDoc } from '../schema';
import { touchingParts } from './touching';

/** Colors closer than this (in OKLab) would look like one part. */
const MIN_DISTANCE = 0.08;

const distance = (a: string, b: string) => {
  const [p, q] = [hexToOklab(a), hexToOklab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/** Used once the borrowed colors run out: the plainest swatches first. */
const FALLBACK = ['white', 'black', 'yellow', 'red', 'blue'];
const EXTRAS = [...PALETTE]
  .sort((a, b) => (FALLBACK.indexOf(a.id) + 1 || 99) - (FALLBACK.indexOf(b.id) + 1 || 99))
  .map((s) => s.hex);
/** A last resort for a part that touches a great many colors. */
const GRID = ['00', '55', 'AA', 'FF'].flatMap((r, _, v) => v.flatMap((g) => v.map((b) => `#${r}${g}${b}`)));

/**
 * The layout of one flag in the colors of another. Parts that matched in the layout still match,
 * unless they touch: in the result no two touching parts (see `touchingParts`) share a color, or
 * have colors too close to tell apart when anything better is available. Borrowed colors are used in the
 * order in which their flag lists them; a layout with more parts gets extra colors from the palette.
 * The result has no name, because it is neither flag.
 */
export function mashup(layoutDoc: FlagDoc, colorDoc: FlagDoc): FlagDoc {
  layoutDoc = withoutHidden(layoutDoc);
  colorDoc = withoutHidden(colorDoc);
  const parts = listParts(layoutDoc);
  const neighbors = new Map(parts.map((p) => [p.layerId, new Set<string>()]));
  for (const [a, b] of touchingParts(layoutDoc)) {
    neighbors.get(a)!.add(b);
    neighbors.get(b)!.add(a);
  }

  // Parts of one color are recolored together, except where two of them touch.
  const groups: string[][] = [];
  const byHex = new Map<string, string[][]>();
  for (const { layerId, hex } of parts) {
    const key = hex.toUpperCase();
    const same = byHex.get(key) ?? [];
    const group = same.find((g) => g.every((id) => !neighbors.get(id)!.has(layerId)));
    if (group) group.push(layerId);
    else {
      const fresh = [layerId];
      same.push(fresh);
      groups.push(fresh);
    }
    byHex.set(key, same);
  }

  const borrowed = [...new Set(listParts(colorDoc).map((p) => p.hex.toUpperCase()))];
  const colorOf = new Map<string, string>();
  const used = new Set<string>();
  for (const group of groups) {
    const around = group.flatMap((id) => [...neighbors.get(id)!]).flatMap((id) => colorOf.get(id) ?? []);
    const room = (hex: string) => Math.min(Infinity, ...around.map((other) => distance(hex, other)));
    const works = (hex: string) => room(hex) >= MIN_DISTANCE;
    const color =
      borrowed.find((hex) => !used.has(hex) && works(hex)) ??
      // Reusing a borrowed color keeps the family together better than adding a stranger.
      borrowed.find(works) ??
      EXTRAS.find(works) ??
      GRID.reduce((best, hex) => (room(hex) > room(best) ? hex : best));
    used.add(color);
    for (const id of group) colorOf.set(id, color);
  }

  // Give every part its own palette entry, then merge the duplicates.
  const palette: string[] = [];
  const paint = (id: string) => {
    const hex = colorOf.get(id)!;
    const at = palette.indexOf(hex);
    return at >= 0 ? at : palette.push(hex) - 1;
  };
  return normalizePalette({
    ...layoutDoc,
    name: '',
    field: { ...layoutDoc.field, colors: layoutDoc.field.colors.map((_, i) => paint(`field.${i}`)) } as FlagDoc['field'],
    overlays: layoutDoc.overlays.map((o) => ({
      ...o,
      color: paint(o.id),
      ...(o.fimbriation ? { fimbriation: { ...o.fimbriation, color: paint(`${o.id}.fimbriation`) } } : {}),
    })),
    charges: layoutDoc.charges.map((c) => ({ ...c, colors: c.colors.map((_, i) => paint(i ? `${c.id}.${i}` : c.id)) })),
    palette,
  });
}
