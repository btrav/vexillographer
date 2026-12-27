import type { FlagDoc, Overlay } from './schema';

/** Rebuild a document with every color reference passed through `map`. */
function mapColors(doc: FlagDoc, map: (ref: number, layerId: string) => number): FlagDoc {
  return {
    ...doc,
    // Tuple lengths are preserved by map(), which the type system cannot see.
    field: { ...doc.field, colors: doc.field.colors.map((c, i) => map(c, `field.${i}`)) } as FlagDoc['field'],
    overlays: doc.overlays.map((o): Overlay => {
      const next = { ...o, color: map(o.color, o.id) };
      if (o.fimbriation) next.fimbriation = { ...o.fimbriation, color: map(o.fimbriation.color, `${o.id}.fimbriation`) };
      return next;
    }),
    charges: doc.charges.map((c) => ({ ...c, colors: c.colors.map((ref, i) => map(ref, i ? `${c.id}.${i}` : c.id)) })),
  };
}

/** Merge duplicate palette entries and drop unused ones. The drawing does not change. */
export function normalizePalette(doc: FlagDoc): FlagDoc {
  const palette: string[] = [];
  const next = mapColors(doc, (ref) => {
    const hex = doc.palette[ref]!.toUpperCase();
    const at = palette.indexOf(hex);
    return at >= 0 ? at : palette.push(hex) - 1;
  });
  return { ...next, palette };
}

/** Recolor every part at once: `color` gets each layer id and its present color. */
export function mapLayerColors(doc: FlagDoc, color: (layerId: string, hex: string) => string): FlagDoc {
  const palette: string[] = [];
  const next = mapColors(doc, (ref, id) => palette.push(color(id, doc.palette[ref]!)) - 1);
  return normalizePalette({ ...next, palette });
}

/**
 * Recolor one part and leave the rest alone, even parts that had the same color.
 * Returns a new document, or the same one if there is no such part or nothing changes.
 */
export function setLayerColor(doc: FlagDoc, layerId: string, hex: string): FlagDoc {
  const color = hex.toUpperCase();
  let changed = false;
  const next = mapColors(doc, (ref, id) => {
    if (id !== layerId || doc.palette[ref] === color) return ref;
    changed = true;
    return doc.palette.length;
  });
  return changed ? normalizePalette({ ...next, palette: [...doc.palette, color] }) : doc;
}

/** Add, change or (with null) remove the edging of an overlay. Unknown ids leave the document as it is. */
export function setFimbriation(
  doc: FlagDoc,
  overlayId: string,
  edging: { hex: string; width?: number } | null,
): FlagDoc {
  if (!doc.overlays.some((o) => o.id === overlayId)) return doc;
  const palette = edging ? [...doc.palette, edging.hex.toUpperCase()] : doc.palette;
  const overlays = doc.overlays.map((o): Overlay => {
    if (o.id !== overlayId) return o;
    const { fimbriation, ...rest } = o;
    if (!edging) return rest as Overlay;
    const width = edging.width ?? fimbriation?.width ?? DEFAULT_FIMBRIATION_WIDTH;
    return { ...rest, fimbriation: { color: palette.length - 1, width } } as Overlay;
  });
  return normalizePalette({ ...doc, palette, overlays });
}

/** In heights of the flag (or canton). */
export const DEFAULT_FIMBRIATION_WIDTH = 0.04;

/** An id for a new overlay or charge that no other uses: "star", then "star-2", ... */
export function uniqueLayerId(doc: FlagDoc, base: string): string {
  const used = new Set([...doc.overlays, ...doc.charges].map((x) => x.id));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** The overlay or charge a layer id belongs to: "saltire.fimbriation" gives "saltire". */
const owner = (layerId: string): string => layerId.split('.')[0]!;

/** Hide or show an overlay or charge. Unknown ids and field parts leave the document as it is. */
export function setHidden(doc: FlagDoc, layerId: string, hide: boolean): FlagDoc {
  const id = owner(layerId);
  const part = [...doc.overlays, ...doc.charges].find((x) => x.id === id);
  if (!part || Boolean(part.hidden) === hide) return doc;
  const change = <T extends { id: string; hidden?: true | undefined }>(x: T): T => {
    if (x.id !== id) return x;
    const { hidden: _, ...rest } = x;
    return (hide ? { ...rest, hidden: true } : rest) as T;
  };
  return { ...doc, overlays: doc.overlays.map(change), charges: doc.charges.map(change) };
}

const shown = new WeakMap<FlagDoc, FlagDoc>();

/**
 * The flag as it is seen: without hidden parts, and without what is drawn inside a hidden canton.
 * The same document always gives the same result, and one with nothing hidden is returned as it is.
 */
export function withoutHidden(doc: FlagDoc): FlagDoc {
  const known = shown.get(doc);
  if (known) return known;
  const gone = new Set([...doc.overlays, ...doc.charges].filter((x) => x.hidden).map((x) => x.id));
  const seen = gone.size
    ? normalizePalette({
        ...doc,
        overlays: doc.overlays.filter((o) => !gone.has(o.id) && !(o.type !== 'canton' && o.region !== undefined && gone.has(o.region))),
        charges: doc.charges.filter((c) => !c.hidden),
      })
    : doc;
  shown.set(doc, seen);
  return seen;
}
