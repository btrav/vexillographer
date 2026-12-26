import { describe, expect, it } from 'vitest';
import {
  blazon, blazonText, checkDesign, constructionSheet, contrast, createFromLayout, decodeShare, describe as inWords, detectLayout, encodeShare,
  findRelatives, FIXTURES, getFixture, listParts, mashup, migrate, render, setHidden, shapes, tips, verdict, withoutHidden, type FlagDoc,
} from '../src';

const doc = (id: string) => getFixture(id)!.doc;

describe('hidden parts', () => {
  it('leaves a flag with nothing hidden as the very same object', () => {
    for (const { doc: d } of FIXTURES) expect(withoutHidden(d)).toBe(d);
  });

  it('hides and shows a part without losing anything', () => {
    const norway = doc('norway');
    const off = setHidden(norway, 'nordic-cross.fimbriation', true);
    expect(shapes(off).map((s) => s.layerId)).toEqual(['field.0']);
    expect(listParts(off).map((p) => Boolean(p.hidden))).toEqual([false, true, true]);
    expect(setHidden(off, 'nordic-cross', true)).toBe(off);
    expect(setHidden(off, 'nordic-cross', false)).toEqual(norway);
    expect(setHidden(norway, 'field.0', true)).toBe(norway);
    expect(setHidden(norway, 'nothing', true)).toBe(norway);
  });

  it('takes what is drawn in a hidden canton with it', () => {
    const base = createFromLayout('canton');
    const nested: FlagDoc = {
      ...base,
      overlays: [...base.overlays, { id: 'cross', type: 'cross', region: 'canton', width: 0.2, color: 0 }],
    };
    const off = setHidden(nested, 'canton', true);
    expect(shapes(off).map((s) => s.layerId)).not.toContain('cross');
    expect(listParts(off).find((p) => p.layerId === 'cross')?.hidden).toBe(true);
    expect(migrate(off).ok).toBe(true);
  });

  it('is the same to every reader as a flag without the part', () => {
    for (const { doc: d } of FIXTURES) {
      for (const id of [...d.overlays, ...d.charges].map((x) => x.id)) {
        const off = setHidden(d, id, true);
        const gone = withoutHidden(off);
        expect(gone).not.toBe(off);
        expect(migrate(gone).ok).toBe(true);
        expect(render(off)).toBe(render(gone));
        expect(inWords(off)).toBe(inWords(gone));
        expect(blazonText(blazon(off))).toBe(blazonText(blazon(gone)));
        expect(detectLayout(off)).toBe(detectLayout(gone));
        expect(contrast(off).map((f) => f.message)).toEqual(contrast(gone).map((f) => f.message));
        expect(tips(off).map((t) => t.observation)).toEqual(tips(gone).map((t) => t.observation));
        expect(constructionSheet(off)).toEqual(constructionSheet(gone));
        expect(checkDesign(off)).toEqual(checkDesign(gone));
        expect(mashup(off, d)).toEqual(mashup(gone, d));
      }
    }
    const off = setHidden(doc('norway'), 'nordic-cross', true);
    expect(verdict(off).fact).toBe(verdict(withoutHidden(off)).fact);
    expect(findRelatives(off).map((r) => r.id)).toEqual(findRelatives(withoutHidden(off)).map((r) => r.id));
  });

  it('survives a share link, and only accepts true', () => {
    const off = setHidden(doc('norway'), 'nordic-cross', true);
    expect(decodeShare(encodeShare(off))).toStrictEqual({ ok: true, doc: off });
    expect(migrate({ ...off, overlays: off.overlays.map((o) => ({ ...o, hidden: false })) }).ok).toBe(false);
  });
});
