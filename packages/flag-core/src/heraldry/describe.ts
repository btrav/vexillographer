import type { FlagDoc } from '../schema';
import { readFlag, type FieldReading, type Group, type Item, type Paint } from './anatomy';
import { tinctureOf } from './tinctures';
import { an, cap, list, numberWord } from './words';

const color = (p: Paint) => tinctureOf(p.hex).colorName;
const colors = (paints: readonly Paint[]) => list(paints.map(color));

const corner = (f: Extract<FieldReading, { type: 'corner-rays' }>) =>
  `${f.row} corner ${f.side === 'hoist' ? 'by the pole' : 'at the free end'}`;
/** The edging between three stripes. */
const between = (f: Extract<FieldReading, { type: 'tierced' }>) =>
  !f.dividers ? '' : f.dividers.length === 1 ? `, with thin ${color(f.dividers[0]!)} lines between them` : `, with a thin ${color(f.dividers[0]!)} line and a thin ${color(f.dividers[1]!)} one between them`;

/** The field as something to stand on: "a blue background". */
function background(f: FieldReading): string {
  switch (f.type) {
    case 'plain':
      return `${an(color(f.paint))} background`;
    case 'halves': {
      const [a, b] = f.paints;
      if (f.plain === 'serrated') return `${an(color(b))} background with ${an(color(a))} zigzag-edged bar at the pole`;
      if (f.term === 'per-pale') return `${f.plain}, ${color(a)} at the pole and ${color(b)} at the free end`;
      return `${f.plain}, ${color(a)} above ${color(b)}`;
    }
    case 'tierced':
      return `three ${f.wavy ? 'wavy ' : ''}${f.vertical ? 'upright' : 'level'} stripes, ${colors(f.bands)}${between(f)}`;
    case 'pall':
      return `${color(f.upper)} above and ${color(f.lower)} below, with ${an(color(f.hoist))} triangle at the pole`;
    case 'barry': {
      const stripes = `${numberWord(f.bands.length)} ${f.wavy ? 'wavy ' : ''}${f.vertical ? 'upright' : 'level'} stripes`;
      return f.alternating
        ? `${stripes}, ${colors(f.bands.slice(0, 2))} by turns`
        : `${stripes}, from the ${f.vertical ? 'pole' : 'top'}: ${colors(f.bands)}`;
    }
    case 'quarterly': {
      const [a, b, c, d] = f.paints as [Paint, Paint, Paint, Paint];
      return `four rectangles, ${color(a)} and ${color(b)} above, ${color(c)} and ${color(d)} below`;
    }
    case 'per-saltire': {
      const [top, hoist, bottom, fly] = f.paints as [Paint, Paint, Paint, Paint];
      return f.simple
        ? `four triangles that meet in the center, ${color(top)} above and below, ${color(hoist)} at the sides`
        : `four triangles that meet in the center, ${color(top)} at the top, ${color(hoist)} at the pole, ${color(bottom)} at the bottom and ${color(fly)} at the free end`;
    }
    case 'checky':
      return `a checkerboard of ${colors(f.paints)}`;
    case 'gyronny':
      return `${numberWord(f.rays)} wedges that meet in the center, ${colors(f.paints)} by turns`;
    case 'corner-rays':
      return `${numberWord(f.paints.length)} rays that fan out from the ${corner(f)}: ${colors(f.paints)}, counted from the ${f.side === 'hoist' ? 'pole' : 'free end'} side`;
  }
}

/** The field on its own, proper term first. */
function alone(f: FieldReading): string {
  switch (f.type) {
    case 'plain':
      return `A plain ${color(f.paint)} field (the background).`;
    case 'halves': {
      const [a, b] = f.paints;
      if (f.plain === 'serrated') return `${cap(an(color(a)))} serrated hoist band (a bar at the pole with a zigzag edge) on ${an(color(b))} background.`;
      if (f.term === 'per-pale') return `A vertical bicolor (${f.plain}): ${color(a)} at the pole, ${color(b)} at the free end.`;
      if (f.term === 'per-fess') return `A horizontal bicolor (${f.plain}): ${color(a)} above ${color(b)}.`;
      const falls = f.term === 'per-bend';
      return `A field ${falls ? 'per bend' : 'per bend sinister'} (split by a diagonal that ${falls ? 'falls' : 'rises'} from the pole side): ${color(a)} above ${color(b)}.`;
    }
    case 'tierced':
      return `A ${f.vertical ? 'vertical' : 'horizontal'} triband (three ${f.vertical ? 'upright' : 'level'} stripes${f.wavy ? ' with wavy edges' : ''}): ${colors(f.bands)}${between(f)}.`;
    case 'pall':
      return `${cap(background(f))}.`;
    case 'barry':
      return `${cap(background(f))}.`;
    case 'quarterly':
      return `A quartered field (${background(f).replace(/^four rectangles, /, 'four rectangles): ')}.`;
    case 'per-saltire':
      return `A field per saltire (${background(f).replace('center, ', 'center): ')}.`;
    case 'checky':
      return `A checky field (a checkerboard) of ${colors(f.paints)}.`;
    case 'gyronny':
      return `A gyronny field (${background(f).replace('center, ', 'center): ')}.`;
    case 'corner-rays':
      return `Rays from a corner (${numberWord(f.paints.length)} bands that fan out from the ${corner(f)}): ${colors(f.paints)}, counted from the ${f.side === 'hoist' ? 'pole' : 'free end'} side.`;
  }
}

const counted = (n: number, hex: Paint, one: string, many: string) =>
  n > 1 ? `${numberWord(n)} ${color(hex)} ${many}` : an(`${color(hex)} ${one}`);

/** A term is explained the first time only. */
class Speaker {
  private readonly told = new Set<string>();

  gloss(term: string, text: string): string {
    if (this.told.has(term)) return '';
    this.told.add(term);
    return ` (${text})`;
  }

  group(g: Group): string {
    const attitude = g.attitude?.text === 'inverted' ? ', upside down' : '';
    const second = g.second ? ` with ${an(color(g.second))} ${g.second.slot}` : '';
    const words = counted(g.count, g, g.plain.one, g.plain.many);
    const gloss = this.gloss(g.plain.one, /^an? /.test(g.plain.gloss) && g.count > 1 ? `each ${g.plain.gloss}` : g.plain.gloss);
    const placed = [g.arrangement?.plain, g.position?.plain].filter((x) => x !== undefined).join(' ');
    const rows = g.rows ? ` in ${numberWord(g.rows.length)} rows` : '';
    return `${words}${gloss}${second}${attitude}${rows}${placed ? ` ${placed}` : ''}`;
  }

  item(it: Item): string {
    let s = counted(it.count, it, it.plain.one, it.plain.many) + this.gloss(it.plain.one, it.plain.gloss);
    if (it.edging) s += ` with ${an(color(it.edging))} fimbriation${this.gloss('fimbriation', 'a thin outline')}`;
    if (it.hoistEdging) {
      s += it.edging
        ? `, ${color(it.hoistEdging)} on the pole side,`
        : ` with ${an(color(it.hoistEdging))} fimbriation${this.gloss('fimbriation', 'a thin outline')} on the pole side`;
    }
    return s;
  }

  /** What lies on a shape and around it, as further sentences. */
  details(it: Item, on = 'On it'): string[] {
    const out: string[] = [];
    if (it.nested) {
      const n = it.nested;
      out.push(`On it is a smaller ${color(n)} one${n.edging ? ` with ${an(color(n.edging))} edge` : ''}.`);
      out.push(...this.details(n).map((s) => s.replace(/^On it/, 'On that')));
    }
    if (it.inside?.length) out.push(`In the canton: ${list(it.inside.map((x) => this.item(x)))}.`, ...it.inside.flatMap((x) => this.details(x)));
    if (it.on.length) {
      const where = it.kind === 'canton' ? 'In the canton' : on;
      out.push(`${where}: ${list(it.on.map((g) => this.group(g)))}.`);
    }
    if (it.between.length) out.push(`Around it: ${list(it.between.map((g) => this.group(g)))}.`);
    return out;
  }
}

/** The flag in plain words, proper terms first, each with a short explanation. */
export function describe(doc: FlagDoc): string {
  const { field, items, loose, stripes } = readFlag(doc);
  const say = new Speaker();
  const out: string[] = [];
  const [first, ...others] = items;

  if (field.type === 'quarterly' && field.charges.some((c) => c.length)) {
    out.push(alone(field));
    const places = ['top quarter by the pole', 'top quarter at the free end', 'bottom quarter by the pole', 'bottom quarter at the free end'];
    field.charges.forEach((groups, i) => {
      if (groups.length) out.push(`In the ${places[i]}: ${list(groups.map((g) => say.group(g)))}.`);
    });
    items.forEach((it) => out.push(`${cap(say.item(it))}.`, ...say.details(it)));
  } else if (stripes) {
    // Four or more stripes are easier to follow in order than as bars laid on a field.
    const { bands, vertical, wavy } = stripes;
    const byTurns = bands.every((b, i) => b.hex === bands[i % 2]!.hex);
    const order = byTurns ? `${colors(bands.slice(0, 2))} by turns` : colors(bands);
    out.push(`A multi-stripe field (${numberWord(bands.length)} ${vertical ? 'upright' : 'level'} stripes${wavy ? ' with wavy edges' : ''}): ${order}, from the ${vertical ? 'pole' : 'top'}.`);
    for (const it of items) {
      if (it.layerId.startsWith('field.')) out.push(...say.details({ ...it, on: [...it.on, ...(it.nested?.on ?? [])], nested: undefined }, 'On the middle stripe'));
      else out.push(`Over the stripes: ${say.item(it)}.`, ...say.details(it));
    }
  } else if (first) {
    const joint = field.type === 'pall' ? 'between' : 'on';
    out.push(`${cap(say.item(first))} ${joint} ${background(field)}.`, ...say.details(first));
    for (const it of others) out.push(`${it.overall ? 'Over it' : 'Also'}: ${say.item(it)}.`, ...say.details(it));
  } else if (loose.length) {
    out.push(`${cap(say.group(loose[0]!))} on ${background(field)}.`);
    loose.shift();
  } else out.push(alone(field));

  if (loose.length) out.push(`Also: ${list(loose.map((g) => say.group(g)))}.`);
  return out.join(' ');
}
