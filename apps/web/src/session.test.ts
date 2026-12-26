// @vitest-environment jsdom
import { createFromLayout, encodeShare, setLayerColor } from '@flag-maker/flag-core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readDocFromLocation } from './features/share';
import { startNewFlag, startSession } from './session';
import { openingFlag, useEditor } from './store';

const s = () => useEditor.getState();
let stop = () => {};
const arrive = (fragment: string) => {
  window.history.replaceState(null, '', `/#${fragment}`);
  stop = startSession();
};

beforeEach(() => {
  vi.useFakeTimers();
  s().load(openingFlag());
});
afterEach(() => {
  stop();
  vi.runAllTimers();
  vi.useRealTimers();
});

it('opens a link, and stops calling it shared after the first change', () => {
  const doc = createFromLayout('saltire', [], { name: 'Test' });
  arrive(encodeShare(doc));
  expect(s()).toMatchObject({ doc, arrival: { kind: 'shared' }, past: [], status: null });
  vi.runAllTimers();
  expect(readDocFromLocation()).toMatchObject({ shared: true });

  s().setDoc(setLayerColor(doc, 'saltire', '#FCD116'));
  expect(s().arrival).toBeNull();
  vi.runAllTimers();
  expect(readDocFromLocation()).toEqual({ ok: true, doc: s().doc, shared: false });
});

it('leaves out an unfit name, says so, and takes it out of the address too', () => {
  arrive(encodeShare(createFromLayout('saltire', [], { name: 'white power' })));
  expect(s().doc.name).toBe('');
  expect(s().status?.fact).toMatch(/cannot be used/);
  vi.runAllTimers();
  expect(readDocFromLocation()).toMatchObject({ ok: true, doc: { name: '' } });
});

it('keeps a broken link in the address until a new flag is started', () => {
  arrive('1.broken');
  expect(s().arrival).toMatchObject({ kind: 'broken' });
  startNewFlag();
  expect(s().arrival).toBeNull();
  expect(readDocFromLocation()).toMatchObject({ ok: true, shared: false });
});

it('does nothing without a link', () => {
  arrive('');
  vi.runAllTimers();
  expect(s().arrival).toBeNull();
  expect(readDocFromLocation()).toBeNull();
});
