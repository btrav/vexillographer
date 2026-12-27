import { listParts, setLayerColor } from '@vexillographer/flag-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addCharge } from './lib/editing';
import { setArrangement } from './lib/dimensions';
import { BURST_MS, openingFlag, useEditor, watchDesign } from './store';

const s = () => useEditor.getState();
const paint = (hex: string, coalesceKey?: string) => s().setDoc(setLayerColor(s().doc, 'field.0', hex), coalesceKey ? { coalesceKey } : {});

beforeEach(() => {
  vi.useFakeTimers();
  s().select('field.0');
  useEditor.setState({ doc: openingFlag(), past: [], future: [], locked: [], status: null, blocked: false, dry: true });
});

describe('undo and redo', () => {
  it('steps back and forth, and a new edit drops the redo steps', () => {
    const start = s().doc;
    paint('#FFFFFF');
    const white = s().doc;
    paint('#111111');
    s().undo();
    expect(s().doc).toBe(white);
    s().undo();
    expect(s().doc).toBe(start);
    s().undo();
    s().redo();
    expect(s().doc).toBe(white);
    paint('#CE1126');
    expect(s().future).toEqual([]);
  });

  it('ignores an edit that changes nothing', () => {
    s().setDoc(s().doc);
    expect(s().past).toHaveLength(0);
  });

  it('merges a burst with one key into one step', () => {
    const start = s().doc;
    paint('#111111', 'a');
    vi.advanceTimersByTime(BURST_MS - 1);
    paint('#222222', 'a');
    expect(s().past).toEqual([start]);
    vi.advanceTimersByTime(BURST_MS);
    paint('#333333', 'a');
    paint('#444444', 'b');
    paint('#555555');
    paint('#666666');
    expect(s().past).toHaveLength(5);
  });

  it('keeps a slow drag in one step, and separates drags', () => {
    paint('#111111', 'drag:1');
    vi.advanceTimersByTime(60_000);
    paint('#222222', 'drag:1');
    expect(s().past).toHaveLength(1);
    paint('#333333', 'drag:2');
    expect(s().past).toHaveLength(2);
  });

  it('does not merge across an undo', () => {
    paint('#111111', 'a');
    s().undo();
    paint('#222222', 'a');
    expect(s().past).toHaveLength(1);
  });
});

describe('layouts', () => {
  it('remembers colors that a smaller layout had no room for', () => {
    paint('#6B2C91');
    const colors = listParts(s().doc).map((p) => p.hex);
    s().pickLayout('saltire');
    s().pickLayout('vertical-triband');
    expect(listParts(s().doc).map((p) => p.hex)).toEqual(colors);
  });

  it('always selects a part that exists', () => {
    s().pickLayout('pall');
    s().select('pall');
    s().undo();
    expect(s().selectedLayerId).toBe('field.0');
    s().select('nonsense');
    expect(s().selectedLayerId).toBe('field.0');
  });

  it('keeps the joke apart from the fact', async () => {
    vi.useRealTimers();
    await s().surprise();
    vi.useFakeTimers();
    expect(s().status).toEqual({ fact: 'Here is a random flag. Change anything you like.', dryLine: 'Nobody asked for it.' });
    paint('#123456');
    expect(s().status).toBeNull();
  });
});

describe('safety', () => {
  it('refuses more symbols than a flag holds', () => {
    let doc = s().doc;
    for (const type of ['ring', 'ring', 'ring'] as const) {
      const added = addCharge(doc, 'star-5');
      doc = setArrangement(added.doc, added.id, type);
    }
    const crowded = { ...doc, charges: doc.charges.map((c) => ({ ...c, arrangement: { ...c.arrangement, count: 50 } })) } as typeof doc;
    const before = s().doc;
    s().setDoc(crowded);
    expect(s().doc).toBe(before);
    expect(s().status?.fact).toMatch(/up to 100 symbols/);
  });

  it('notices a blocked design a moment after the edit, and when it is loaded', () => {
    const symbol = (id: string, charge: string, size: number, color: number) =>
      ({ id, charge, x: 0.5, y: 0.5, size, rotation: 45, arrangement: { type: 'single' as const }, colors: [color] });
    const bad = {
      ...openingFlag(), palette: ['#CE1126', '#FFFFFF', '#000000'], field: { type: 'plain' as const, colors: [0] as [number] },
      charges: [symbol('a', 'disc', 0.7, 1), symbol('b', 'cross', 0.5, 2)],
    };
    const stop = watchDesign();
    s().setDoc(bad);
    vi.advanceTimersByTime(200);
    expect(s().blocked).toBe(true);
    s().undo();
    vi.advanceTimersByTime(200);
    expect(s().blocked).toBe(false);
    s().load(bad);
    expect(s().blocked).toBe(true);
    stop();
  });
});
