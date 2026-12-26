import { listParts, setLayerColor } from '@flag-maker/flag-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BURST_MS, openingFlag, useEditor } from './store';

const s = () => useEditor.getState();
const paint = (hex: string, coalesceKey?: string) => s().setDoc(setLayerColor(s().doc, 'field.0', hex), coalesceKey ? { coalesceKey } : {});

beforeEach(() => {
  vi.useFakeTimers();
  s().select('field.0');
  useEditor.setState({ doc: openingFlag(), past: [], future: [], locked: [], status: '', dry: true });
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

  it('speaks in the chosen voice', () => {
    s().surprise();
    expect(s().status).toBe('A flag nobody asked for. Change anything you like.');
    s().setDry(false);
    s().surprise();
    expect(s().status).toBe('Here is a random flag. Change anything you like.');
    paint('#123456');
    expect(s().status).toBe('');
  });
});
