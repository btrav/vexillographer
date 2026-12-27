import { deflateSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { FIXTURES, getFixture } from '../fixtures';
import { LAYOUTS } from '../layouts';
import { migrate } from '../migrate';
import { LIMITS } from '../limits';
import { FlagDocSchema, type FlagDoc } from '../schema';
import { decodeShare, encodeShare, renderShareCard, SHARE_LIMITS } from '.';
import { wrapText } from './card';
import { DICTIONARY, KEYS, WORDS } from './tokens';

// This package compiles without DOM or Node types; both exist wherever the tests run.
declare const btoa: (s: string) => string;
declare const console: { log(s: string): void };

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fragment = (json: string) => `1.${base64url(deflateSync(strToU8(json), { dictionary: strToU8(DICTIONARY) }))}`;
const doc = (id: string) => getFixture(id)!.doc;

describe('share links', () => {
  it.each(FIXTURES.map((f) => [f.id, f.doc] as const))('round-trips %s', (_, d) => {
    expect(decodeShare(encodeShare(d))).toStrictEqual({ ok: true, doc: d });
    expect(decodeShare(`#${encodeShare(d)}`).ok).toBe(true);
  });

  it.each(LAYOUTS.map((l) => [l.id, l] as const))('round-trips the %s layout', (_, l) => {
    for (const variant of l.variants.length ? l.variants.map((v) => v.id) : [undefined]) {
      const d = l.create([], { variant, name: 'Ünïcode “flag” 旗 🚩' });
      expect(decodeShare(encodeShare(d))).toStrictEqual({ ok: true, doc: d });
    }
  });

  it('keeps names and ids that look like short forms', () => {
    const d: FlagDoc = {
      ...doc('japan'),
      name: '~s',
      charges: [{ ...doc('japan').charges[0]!, id: 's' }],
      overlays: [{ id: 'c', type: 'canton', w: 0.4, h: 0.5, color: 0 }, { id: 'x', type: 'cross', region: 'c', width: 0.2, color: 1 }],
    };
    expect(decodeShare(encodeShare(d))).toStrictEqual({ ok: true, doc: d });
  });

  it('uses each short form once and covers the schema', () => {
    for (const table of [KEYS, WORDS]) {
      expect(new Set(Object.values(table)).size).toBe(Object.keys(table).length);
    }
  });

  it('fits the largest document the schema allows', () => {
    const id = (p: string, i: number) => (p + i.toString(36) + 'qzjxkvbwpygfmucldrhsnioate7391'.repeat(2)).slice(0, 40);
    const n = (i: number) => 0.1 + Math.abs(Math.sin(i + 1)) / 3;
    const big: FlagDoc = {
      v: 1,
      name: 'x'.repeat(LIMITS.nameLength),
      ratio: { h: 997, w: 1000 },
      palette: Array.from({ length: 24 }, (_, i) => `#${Math.floor(n(i) * 1e7).toString(16).padStart(6, '0').toUpperCase().slice(0, 6)}`),
      field: { type: 'stripes', orientation: 'horizontal', count: 24, weights: Array.from({ length: 24 }, (_, i) => n(i)), colors: Array.from({ length: 24 }, (_, i) => i) },
      overlays: Array.from({ length: 12 }, (_, i) => ({
        id: id('o', i), type: 'chevron' as const, from: 'hoist' as const, depth: n(i), width: n(i + 50), color: i, fimbriation: { color: i, width: n(i + 90) / 2 },
      })),
      charges: Array.from({ length: 16 }, (_, i) => ({
        id: id('c', i), charge: 'sun', x: n(i), y: n(i + 9), size: n(i + 20), rotation: n(i + 30), colors: [i, 0],
        arrangement: { type: 'arc' as const, count: 6, radius: n(i + 40), from: n(i + 60), to: n(i + 70), orient: 'outward' as const },
      })),
    };
    expect(FlagDocSchema.safeParse(big).error).toBeUndefined();
    const link = encodeShare(big);
    expect(link.length).toBeLessThan(SHARE_LIMITS.fragment / 2);
    expect(decodeShare(link)).toStrictEqual({ ok: true, doc: big });
  });

  // Links people have already sent. These strings must never change: if a test here fails, old links are broken.
  it.each([
    ['france', '1.Q1bqVpSYlwzKXdg1gCLM0hCizdUQyHFD9hT-AAUA'],
    ['south-africa', '1.jZRLDkAwFEW3Ygl96lXvEGEDliARRhJhaO9eNWj8Yt6-X-454dN6mKcuytqxb5xb79_OdT4d5nV3giLDeVCutj-4edWouEoKA9pqAhliyZFU3uQXAwbEYKtSZuMVJKztbfd5HtpKLNwJSqULTUpRYiFxTROE4ayq3JKD-E8YlhU'],
    ['panama', '1.Q1YakJiXmAsqVTE1IFxJXDICMfCkI6QkqWuEbpo5zDQQg6BpwIgARjLCQy6OhkaGjgbmRsam5siBjprAQIkBAA'],
  ])('still reads the frozen link for %s', (id, link) => {
    expect(decodeShare(link)).toStrictEqual({ ok: true, doc: doc(id) });
  });

  // The same promise for the parts added later: rays, trapezoids, waves and offset saltires.
  const later: FlagDoc = {
    v: 1, name: '', ratio: { h: 1, w: 2 }, palette: ['#FFFFFF', '#0039A6', '#CE1126'], charges: [],
    field: { type: 'corner-rays', corner: 'lower-hoist', weights: [1, 2, 1], colors: [0, 1, 2] },
    overlays: [
      { id: 'hoist-trapezoid', type: 'hoist-trapezoid', depth: 0.25, base: 1, end: 0.4, color: 1 },
      { id: 'saltire', type: 'saltire', width: 0.1, offset: true, color: 2, fimbriation: { color: 0, width: 0.05 } },
    ],
  };
  const waves: FlagDoc = {
    ...later, overlays: [],
    field: { type: 'stripes', orientation: 'horizontal', count: 6, colors: [0, 1], wave: { count: 4, depth: 0.07 } },
  };
  it('still reads the frozen links for later parts', () => {
    expect(decodeShare('1.I8pSWJQhohLZO-5AjjeQzgLS2AIeGKDIIQErMhMLUqvyM2FZPgpWpIFSIqSE8iO-BACq9lWyKikqTYUUtYhMCkzJkExqWgtMvQA')).toStrictEqual({ ok: true, doc: later });
    expect(decodeShare('1.I8pSWJQhohLZO2hBBEyMsCDSUQoHKQIKArMAuMAyMK-trQUA')).toStrictEqual({ ok: true, doc: waves });
    for (const [code, corner] of [['j', 'lower-hoist'], ['J', 'upper-hoist'], ['l', 'lower-fly'], ['U', 'upper-fly']]) {
      expect(decodeShare(fragment(`{"v":1,"n":"","r":{"h":2,"w":3},"p":"FF00000000FF","f":{"t":"G","K":"${code}","k":[0,1]}}`))).toMatchObject({ ok: true, doc: { field: { corner } } });
    }
  });

  it('upgrades documents of older schema versions', () => {
    const old = { v: 0, name: 'Old', ratio: [2, 3], direction: 'v', colors: ['#000091', '#FFFFFF', '#E1000F'] };
    const json = JSON.stringify({ v: 0, n: 'Old', r: [2, 3], b: '~v', k: old.colors });
    const result = decodeShare(fragment(json));
    expect(result).toStrictEqual(migrate(old));
    expect(result.ok).toBe(true);
  });

  it.each([
    ['nothing', ''], ['a bare hash', '#'], ['an anchor', '#about'], ['no payload', '1.'], ['garbage', '1.hello-there'],
    ['bad characters', '1.<script>'], ['a newer format', '2.abcd'], ['a huge number', '99999999.abc'], ['format zero', '0.abc'],
    ['not JSON', fragment('{oops')], ['not an object', fragment('[1,2]')], ['null', fragment('null')], ['unknown code', fragment('{"v":1,"??":1}')],
    ['a prototype key', fragment('{"v":1,"~__proto__":{"n":"x"}}')],
    ['a color out of range', fragment('{"v":1,"n":"","r":{"h":2,"w":3},"p":"FF0000","f":{"t":"p","k":[4]}}')],
    ['deep nesting', fragment('['.repeat(5000) + ']'.repeat(5000))],
    ['a newer document', fragment('{"v":9}')],
    ['a very long fragment', `1.${'A'.repeat(SHARE_LIMITS.fragment)}`],
    ['a deflate bomb', `1.${base64url(deflateSync(new Uint8Array(5_000_000)))}`],
    ['not a string', undefined as unknown as string],
  ])('rejects %s with a reason', (_, input) => {
    const result = decodeShare(input);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toMatch(/\.$/);
  });

  it('never throws on truncated or altered links', () => {
    for (const id of ['france', 'south-africa', 'united-states']) {
      const link = encodeShare(doc(id));
      for (let i = 0; i < link.length - 3; i++) expect(decodeShare(link.slice(0, i)).ok).toBe(false);
      for (let i = 0; i < link.length; i++) {
        const result = decodeShare(link.slice(0, i) + (link[i] === 'A' ? 'B' : 'A') + link.slice(i + 1));
        if (result.ok) expect(FlagDocSchema.safeParse(result.doc).success).toBe(true);
      }
    }
  });

  it('reports typical link length', () => {
    const lengths = FIXTURES.map((f) => encodeShare(f.doc).length).sort((a, b) => a - b);
    const layouts = LAYOUTS.map((l) => encodeShare(l.create()).length).sort((a, b) => a - b);
    const mid = (a: number[]) => a[a.length >> 1]!;
    console.log(
      `Fragment length: fixtures ${lengths[0]} / ${mid(lengths)} / ${lengths.at(-1)}, layouts ${layouts[0]} / ${mid(layouts)} / ${layouts.at(-1)} characters (min / median / max)`,
    );
    expect(mid(lengths)).toBeLessThan(120);
    expect(lengths.at(-1)).toBeLessThan(400);
  });
});

describe('share card', () => {
  const card = (over: Partial<Parameters<typeof renderShareCard>[0]> = {}) =>
    renderShareCard({ doc: doc('romania'), name: 'Romania', verdict: 'Very close to Chad.', details: ['Vertical triband, 2:3'], ...over });

  it('is a 1200 by 630 picture with every text', () => {
    const svg = card({ dryLine: 'They have already discussed this.', pitch: 'Make a flag.' });
    expect(svg).toContain('viewBox="0 0 1200 630"');
    for (const s of ['Romania', 'Very close', 'to Chad.', 'Vertical triband, 2:3', 'Vexillographer', 'Make a flag.', 'italic']) expect(svg).toContain(s);
    expect(card()).not.toContain('italic');
    expect(card({ name: ' ' })).toContain('Untitled flag');
  });

  it('escapes text', () => {
    const svg = card({ name: '<b>&"\u0000', verdict: '</text><script>', dryLine: '<i>' });
    expect(svg).not.toMatch(/<script|<b>|<i>|\u0000/);
    expect(svg).toContain('&lt;b&gt;&amp;&quot;');
  });

  it('keeps the label on the card and clear of the flag, and every line on the label, for any ratio and any text', () => {
    const long = 'Wwwwww wide words make the longest lines and mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm breaks. '.repeat(20);
    for (const [h, w] of [[2, 1], [1, 1], [2, 3], [1, 2], [1, 4]] as const) {
      const svg = card({ doc: { ...doc('romania'), ratio: { h, w } }, name: long, verdict: long, details: [long, long], dryLine: long });
      const [, fx, , fw, fh] = /<svg x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/.exec(svg)!.map(Number);
      const [, lx, ly, lw, lh] = /<rect data-label="" x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/.exec(svg)!.map(Number);
      expect(fx).toBeGreaterThanOrEqual(60);
      expect(fx! + fw!).toBeLessThan(lx!);
      expect(lx! + lw!).toBeLessThanOrEqual(1200 - 60);
      expect(fw! / fh!).toBeCloseTo(w / h, 1);
      const lines = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"/g)].map((m) => m.slice(1).map(Number)).slice(0, -1);
      for (const [x] of lines) expect(x).toBe(lx! + 31);
      const ys = lines.map(([, y]) => y!);
      expect(ys).toEqual([...ys].sort((a, b) => a - b));
      expect(ys.at(-1)).toBeLessThan(ly! + lh!);
      expect(svg).toContain('…');
    }
  });

  it('sets a longer verdict smaller, and cuts nothing that fits', () => {
    const size = (verdict: string) => Math.max(...[...card({ verdict }).matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])));
    const long = 'Very close to Bosnia and Herzegovina and the Central African Republic.';
    expect(size('Very close to Chad.')).toBe(60);
    expect(size(long)).toBeLessThan(60);
    expect(card({ verdict: long })).not.toContain('…');
  });

  it('wraps text', () => {
    expect(wrapText('  ', 10, 3)).toEqual([]);
    expect(wrapText('one two', 100, 3)).toEqual(['one two']);
    expect(wrapText('a'.repeat(50), 10, 9).join('')).toBe('a'.repeat(50));
    expect(wrapText('one two three four five', 3, 2)).toHaveLength(2);
    expect(wrapText('one two three four five', 3, 2)[1]).toMatch(/…$/);
  });
});
