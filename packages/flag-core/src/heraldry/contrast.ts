import { setFimbriation, withoutHidden } from '../edit';
import { getSwatch } from '../palette';
import { listParts, type Part } from '../parts';
import type { FlagDoc } from '../schema';
import { coverage, type Coverage } from './coverage';
import { looksSame, luminanceRatio, tinctureOf } from './tinctures';
import { cap, list, lower, unique } from './words';

export interface Fix {
  /** Button text: "Add fimbriation (a white outline)". */
  label: string;
  /** Returns a new document. */
  apply(doc: FlagDoc): FlagDoc;
}

export type ContrastKind =
  /** A shape has the color of what it sits on. */
  | 'invisible'
  /** Light on light, or dark on dark. */
  | 'tincture-rule'
  /** Legal by the rule, but close in brightness. */
  | 'low-contrast'
  /** An edging that does not show. */
  | 'edging'
  /** Two field parts side by side in one color. */
  | 'merged-neighbors'
  /** Two field parts side by side, close in brightness. */
  | 'close-neighbors';

export interface ContrastFinding {
  kind: ContrastKind;
  /** The shape first, then what it sits on or beside. */
  layerIds: string[];
  /** Colors in the same order, #RRGGBB. */
  colors: string[];
  /** For 'tincture-rule': whether the clash is between two metals (light) or two colors (dark). */
  metal?: boolean;
  /** One plain sentence. */
  message: string;
  fix?: Fix;
}

/** Below this luminance ratio, two colors tend to merge at a distance. */
export const MIN_RATIO = 1.6;
/** Contacts that make up less of a shape's border than this are ignored (corners, tips). */
const MIN_SHARE = 0.08;
/** Fewer touching cells than this is a corner, not a side. */
const MIN_CONTACT = 5;

interface Ground {
  id: string;
  hex: string;
  /** Share of the shape's border that touches it. */
  share: number;
}

const name = (hex: string) => tinctureOf(hex).colorName;
const isMetal = (hex: string) => tinctureOf(hex).metal;
const the = (term: string) => `the ${lower(term)}`;

/** What a set of layers visibly sits on: the earlier parts that it touches in the finished flag. */
function groundsOf(own: readonly string[], cov: Coverage, parts: ReadonlyMap<string, Part>): Ground[] {
  const first = Math.min(...own.map((id) => cov.ids.indexOf(id)));
  const found = cov.ids
    .slice(0, first)
    .map((id) => ({ id, hex: parts.get(id)!.hex, share: own.reduce((sum, o) => sum + cov.contact(o, id), 0) }));
  const total = found.reduce((sum, g) => sum + g.share, 0);
  return found.map((g) => ({ ...g, share: g.share / total })).filter((g) => g.share >= MIN_SHARE);
}

/** The outline that sets a shape off: white around dark colors, the flag's darkest color (or black) around light ones. */
function outlineFor(doc: FlagDoc, metal: boolean, avoid: readonly string[]): string {
  const works = (hex: string) => avoid.every((a) => luminanceRatio(hex, a) >= 3);
  if (!metal) return getSwatch('white').hex;
  const own = doc.palette.filter((hex) => !isMetal(hex) && works(hex));
  return own.sort((a, b) => luminanceRatio(b, '#FFFFFF') - luminanceRatio(a, '#FFFFFF'))[0] ?? getSwatch('black').hex;
}

/** Add an edging around several overlays at once. */
export function outlineFix(doc: FlagDoc, overlayIds: readonly string[], metal: boolean, avoid: readonly string[]): Fix {
  const hex = outlineFor(doc, metal, avoid);
  return {
    label: `Add fimbriation (a ${name(hex)} outline)`,
    apply: (d) => overlayIds.reduce((next, id) => setFimbriation(next, id, { hex }), d),
  };
}

/**
 * Check every shape against what it sits on (rule of tincture), and field parts against their
 * neighbors (brightness only). A shape on a mix of light and dark is exempt from the rule, as in
 * heraldry, and an outline of the opposite kind satisfies it.
 */
export function contrast(doc: FlagDoc): ContrastFinding[] {
  doc = withoutHidden(doc);
  const cov = coverage(doc);
  const parts = new Map(listParts(doc).map((p) => [p.layerId, p]));
  const out: ContrastFinding[] = [];

  const checkShape = (id: string, slots: readonly string[], edging: string | undefined, fixable: boolean) => {
    const own = edging === undefined ? slots : [edging, ...slots];
    const grounds = groundsOf(own, cov, parts);
    if (!grounds.length) return;
    const edgeHex = edging && parts.get(edging)!.hex;

    for (const slot of slots) {
      const part = parts.get(slot)!;
      const { hex } = part;
      const same = grounds.filter((g) => looksSame(g.hex, hex));
      const sameShare = same.reduce((sum, g) => sum + g.share, 0);
      const others = grounds.filter((g) => !same.includes(g));
      const metal = isMetal(hex);
      const where = (gs: readonly Ground[]) => ({
        layerIds: [slot, ...gs.map((g) => g.id)],
        colors: [hex, ...gs.map((g) => g.hex)],
      });
      const fix = (gs: readonly Ground[]) =>
        fixable ? { fix: outlineFix(doc, [id], metal, [hex, ...gs.map((g) => g.hex)]) } : {};

      const edgeShows = edgeHex !== undefined && !looksSame(edgeHex, hex) && !grounds.every((g) => looksSame(g.hex, edgeHex));
      if (sameShare >= 0.4 && !edgeShows) {
        const all = others.length === 0;
        out.push({
          kind: 'invisible',
          ...where(same),
          message: all
            ? `${cap(the(part.term))} is the same color as what it sits on, so it cannot be seen.`
            : `${cap(the(part.term))} is the same color as part of what it sits on, so that part of it cannot be seen.`,
          ...fix(same),
        });
        continue;
      }
      if (!others.length) continue;

      const clash = others.every((g) => isMetal(g.hex) === metal);
      const edged = edgeShows && others.every((g) => isMetal(g.hex) !== isMetal(edgeHex));
      if (clash) {
        if (!edged) {
          const names = unique(others.map((g) => name(g.hex)));
          out.push({
            kind: 'tincture-rule',
            ...where(others),
            metal,
            message: `${cap(name(hex))} on ${list(names)} can be hard to tell apart from far away.`,
            ...fix(others),
          });
        }
        continue;
      }
      const close = others.filter((g) => isMetal(g.hex) !== metal && g.share >= 0.3 && luminanceRatio(g.hex, hex) < MIN_RATIO);
      if (close.length && !edgeShows) {
        out.push({
          kind: 'low-contrast',
          ...where(close),
          message: `${cap(name(hex))} and ${list(unique(close.map((g) => name(g.hex))))} are close in brightness and may merge at a distance.`,
        });
      }
    }

    if (edgeHex !== undefined) {
      const { hex } = parts.get(id)!;
      const hidden = grounds.filter((g) => looksSame(g.hex, edgeHex)).reduce((sum, g) => sum + g.share, 0) >= 0.75;
      const faint = grounds.every((g) => luminanceRatio(g.hex, edgeHex) < MIN_RATIO);
      const ofShape = looksSame(hex, edgeHex);
      if (hidden || ofShape || faint) {
        const on = unique(grounds.map((g) => name(g.hex)));
        out.push({
          kind: 'edging',
          layerIds: [edging!, ...(ofShape ? [id] : grounds.map((g) => g.id))],
          colors: [edgeHex, ...(ofShape ? [hex] : grounds.map((g) => g.hex))],
          message: ofShape
            ? `The ${name(edgeHex)} outline is the same color as the shape inside it, so it cannot be seen.`
            : hidden
              ? `The ${name(edgeHex)} outline is the same color as the background, so it cannot be seen.`
              : `A ${name(edgeHex)} outline on ${list(on)} is hard to see.`,
        });
      }
    }
  };

  // Field parts, and bars along the pole, lie side by side: brightness only.
  const divisions = new Set(doc.field.colors.map((_, i) => `field.${i}`));
  for (const o of doc.overlays) {
    if (o.type === 'hoist-band' && o.region === undefined && !o.fimbriation) divisions.add(o.id);
    else checkShape(o.id, [o.id], o.fimbriation && `${o.id}.fimbriation`, true);
  }
  for (const c of doc.charges) checkShape(c.id, c.colors.map((_, i) => (i ? `${c.id}.${i}` : c.id)), undefined, false);

  const sides = [...divisions];
  const stripes = doc.field.type === 'stripes';
  sides.forEach((a, i) => {
    for (const b of sides.slice(i + 1)) {
      if (cov.contact(a, b) < MIN_CONTACT) continue;
      const [p, q] = [parts.get(a)!.hex, parts.get(b)!.hex];
      const base = { layerIds: [a, b], colors: [p, q] };
      if (looksSame(p, q)) {
        const both = stripes && a.startsWith('field.') && b.startsWith('field.');
        out.push({
          kind: 'merged-neighbors',
          ...base,
          message: both
            ? 'Two neighboring stripes are the same color, so they read as one wide stripe.'
            : 'Two neighboring parts are the same color, so they read as one.',
        });
      } else if (luminanceRatio(p, q) < MIN_RATIO) {
        out.push({
          kind: 'close-neighbors',
          ...base,
          message: `${cap(name(p))} and ${name(q)} side by side are close in brightness and may merge at a distance.`,
        });
      }
    }
  });
  return out;
}
