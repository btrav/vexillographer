import type { FlagDoc } from '../schema';
import { readFlag, type FieldReading, type Group, type Item, type Paint } from './anatomy';
import type { GlossaryKey } from './glossary';
import { tinctureOf } from './tinctures';
import { cap, numberWord } from './words';

export interface BlazonSegment {
  text: string;
  /** Set when the text is a term with a definition in GLOSSARY. */
  term?: GlossaryKey;
  /** The part of the flag it names. */
  layerId?: string;
}

export interface Blazon {
  /** Joined together, their texts are the whole blazon. */
  segments: BlazonSegment[];
  /** True when a herald could not redraw the flag from these words alone, or a term is stretched. */
  approximate: boolean;
  /** What is missing or stretched, in plain sentences. */
  gaps: string[];
}

class Writer {
  readonly segments: BlazonSegment[] = [];

  text(text: string): this {
    const last = this.segments.at(-1);
    if (last && !last.term && !last.layerId) last.text += text;
    else if (text) this.segments.push({ text });
    return this;
  }
  term(text: string, term: GlossaryKey, layerId?: string): this {
    this.segments.push({ text, term, ...(layerId === undefined ? {} : { layerId }) });
    return this;
  }
  tincture(p: Paint): this {
    const t = tinctureOf(p.hex);
    return this.term(t.tincture, t.term, p.layerId);
  }
  /** "Argent, Gules and Azure". */
  tinctures(paints: readonly Paint[]): this {
    paints.forEach((p, i) => {
      if (i) this.text(i === paints.length - 1 ? ' and ' : ', ');
      this.tincture(p);
    });
    return this;
  }
  count(n: number, noun: string): this {
    return this.text(n > 1 ? `${numberWord(n)} ` : /^[aeiou]/i.test(noun) ? 'an ' : 'a ');
  }

  group(g: Group): this {
    if (g.overall) this.term('overall', 'overall').text(' ');
    if (g.position) {
      this.term(g.position.text, g.position.term ?? 'charge', g.layerId).text(' ');
    }
    this.count(g.count, g.noun).term(g.count > 1 ? g.nouns : g.noun, g.term, g.layerId);
    if (g.attitude) {
      this.text(' ');
      if (g.attitude.term) this.term(g.attitude.text, g.attitude.term, g.layerId);
      else this.text(g.attitude.text);
    }
    if (g.arrangement) {
      this.text(' ');
      if (g.arrangement.term) this.term(g.arrangement.text, g.arrangement.term, g.layerId);
      else this.text(g.arrangement.text);
    }
    this.text(' ').tincture(g);
    if (g.second) this.text(`, the ${g.second.slot} `).tincture(g.second);
    if (g.rows) this.text(`, ${g.rows.map((n, i) => (i === g.rows!.length - 1 ? ' and ' : i ? ', ' : '') + numberWord(n)).join('')}`);
    return this;
  }
  groups(all: readonly Group[]): this {
    all.forEach((g, i) => (i ? this.text(' and ') : this).group(g));
    return this;
  }

  /** `again` writes "another" for the same shape on top of itself. */
  item(it: Item, again = false): this {
    if (it.overall) this.term('overall', 'overall').text(' ');
    const holds = it.on.length > 0 || it.nested !== undefined || (it.inside?.length ?? 0) > 0;
    if (holds) this.text('on ');
    if (again && it.term !== 'pile') this.term('another', it.term, it.layerId);
    else {
      this.count(it.count, it.noun).term(it.count > 1 ? it.nouns : it.noun, it.term, it.layerId);
      for (const w of it.after) {
        this.text(' ');
        if (w.term) this.term(w.text, w.term, it.layerId);
        else this.text(w.text);
      }
    }
    this.text(' ').tincture(it);
    if (it.edging) this.text(' ').term('fimbriated', 'fimbriated', it.edging.layerId).text(' ').tincture(it.edging);
    if (it.hoistEdging) {
      if (!it.edging) this.text(' ').term('fimbriated', 'fimbriated', it.hoistEdging.layerId);
      else this.text(' and');
      this.text(' toward the ').term('hoist', 'hoist').text(' ').tincture(it.hoistEdging);
    }
    if (it.between.length) this.text(' between ').groups(it.between);
    if (it.nested) this.text(' ').item(it.nested, true);
    if (it.nested && it.on.length) this.text(' and');
    it.inside?.forEach((x, i) => this.text(i ? ', ' : ' ').item(x));
    if (it.on.length) this.text(it.inside?.length ? ', ' : ' ').groups(it.on);
    return this;
  }

  field(f: FieldReading): this {
    switch (f.type) {
      case 'plain':
        return this.tincture(f.paint);
      case 'halves': {
        const names = { 'per-pale': 'Per pale', 'per-fess': 'Per fess', 'per-bend': 'Per bend', 'per-bend-sinister': 'Per bend sinister' };
        this.term(names[f.term as keyof typeof names], f.term);
        if (f.line) this.text(' ').term(f.line, f.line);
        return this.text(' ').tinctures(f.paints);
      }
      case 'tierced':
        this.term(f.vertical ? 'Tierced per pale' : 'Tierced per fess', f.vertical ? 'tierced-per-pale' : 'tierced-per-fess');
        if (f.wavy) this.text(' ').term('wavy', 'wavy');
        this.text(' ').tinctures(f.bands);
        if (f.dividers) this.text(', ').term('fimbriated', 'fimbriated', f.dividers[0]!.layerId).text(' ').tinctures(f.dividers);
        return this;
      case 'pall':
        return this.term('Tierced per pall', 'tierced-per-pall').text(' from the ').term('hoist', 'hoist').text(' ').tinctures([f.hoist, f.upper, f.lower]);
      case 'barry':
        this.term(f.vertical ? 'Paly' : 'Barry', f.vertical ? 'paly' : 'barry');
        if (f.wavy) this.text(' ').term('wavy', 'wavy');
        this.text(` of ${numberWord(f.bands.length)} `);
        return this.tinctures(f.alternating ? f.bands.slice(0, 2) : f.bands);
      case 'quarterly': {
        this.term('Quarterly', 'quarterly');
        const charged = f.charges.some((c) => c.length);
        if (f.simple && !charged) return this.text(' ').tinctures(f.paints.slice(0, 2));
        const names = ['first', 'second', 'third', 'fourth'];
        if (charged) {
          this.text(', ');
          f.paints.forEach((p, i) => {
            this.text(`${i ? '; ' : ''}${names[i]} `).tincture(p);
            if (f.charges[i]!.length) this.text(', ').groups(f.charges[i]!);
          });
          return this;
        }
        // Opposite quarters of one color are named together: "first and fourth Argent".
        const [a, b, c, d] = f.paints as [Paint, Paint, Paint, Paint];
        const rows: Array<[string, Paint]> =
          a.hex === d.hex
            ? [['first and fourth', a], ['second', b], ['third', c]]
            : b.hex === c.hex
              ? [['first', a], ['second and third', b], ['fourth', d]]
              : [['first', a], ['second', b], ['third', c], ['fourth', d]];
        rows.forEach(([name, p], i) => this.text(`${i === 0 ? ', ' : i === rows.length - 1 ? ' and ' : ', '}${name} `).tincture(p));
        return this;
      }
      case 'per-saltire': {
        this.term('Per saltire', 'per-saltire');
        if (f.simple) return this.text(' ').tinctures(f.paints.slice(0, 2));
        const [top, hoist, bottom, fly] = f.paints as [Paint, Paint, Paint, Paint];
        this.text(', ').term('in chief', 'in-chief', top.layerId).text(' ').tincture(top);
        this.text(', at the ').term('hoist', 'hoist', hoist.layerId).text(' ').tincture(hoist);
        this.text(', ').term('in base', 'in-base', bottom.layerId).text(' ').tincture(bottom);
        return this.text(' and in the ').term('fly', 'fly', fly.layerId).text(' ').tincture(fly);
      }
      case 'checky':
        return this.term('Checky', 'checky').text(' ').tinctures(f.paints);
      case 'gyronny':
        return this.term('Gyronny', 'gyronny').text(` of ${numberWord(f.rays)} `).tinctures(f.paints);
      case 'corner-rays':
        this.text(`${cap(numberWord(f.paints.length))} `).term('rays', 'corner-rays').text(' ').term('issuant', 'issuant');
        this.text(` from the ${f.row} `).term(f.side, f.side);
        return this.text(' corner, ').tinctures(f.paints);
    }
  }
}

/** The flag in the language of heraldry, written from its structure. */
export function blazon(doc: FlagDoc): Blazon {
  const { field, items, loose, gaps, approximate } = readFlag(doc);
  const w = new Writer();
  w.field(field);
  // Symbols on the field come before a frame or a canton, and before shapes they do not touch.
  const mains = items.filter((i) => i.kind !== 'border' && i.kind !== 'canton');
  const rest = items.filter((i) => i.kind === 'border' || i.kind === 'canton');
  const charged = field.type === 'quarterly' && field.charges.some((c) => c.length);
  const next = () => w.text(charged ? '; ' : ', ');
  mains.forEach((it) => next().item(it));
  loose.forEach((g) => next().group(g));
  rest.forEach((it) => next().item(it));
  w.text('.');
  const [first] = w.segments;
  if (first) first.text = cap(first.text);
  return { segments: w.segments, approximate, gaps };
}

export const blazonText = (b: Blazon): string => b.segments.map((s) => s.text).join('');
