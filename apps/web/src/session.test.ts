// @vitest-environment jsdom
import { createFromLayout, encodeShare, setLayerColor } from '@vexillographer/flag-core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readDocFromLocation } from './features/share';
import { startNewFlag, startSession } from './session';
import { openingFlag, useEditor } from './store';

const s = () => useEditor.getState();
let stop = () => {};
const arrive = async (fragment: string) => {
  window.history.replaceState(null, '', `/#${fragment}`);
  const session = startSession();
  stop = session.stop;
  await session.ready;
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

it('opens a link, and stops calling it shared after the first change', async () => {
  const doc = createFromLayout('saltire', [], { name: 'Test' });
  await arrive(encodeShare(doc));
  expect(s()).toMatchObject({ doc, arrival: { kind: 'shared' }, past: [], status: null });
  vi.runAllTimers();
  expect(await readDocFromLocation()).toMatchObject({ shared: true });

  s().setDoc(setLayerColor(doc, 'saltire', '#FCD116'));
  expect(s().arrival).toBeNull();
  vi.runAllTimers();
  expect(await readDocFromLocation()).toEqual({ ok: true, doc: s().doc, shared: false });
});

it('leaves out an unfit name, says so, and takes it out of the address too', async () => {
  await arrive(encodeShare(createFromLayout('saltire', [], { name: 'white power' })));
  expect(s().doc.name).toBe('');
  expect(s().status?.fact).toMatch(/cannot be used/);
  vi.runAllTimers();
  expect(await readDocFromLocation()).toMatchObject({ ok: true, doc: { name: '' } });
});

it('keeps a broken link in the address until a new flag is started', async () => {
  await arrive('1.broken');
  expect(s().arrival).toMatchObject({ kind: 'broken' });
  startNewFlag();
  expect(s().arrival).toBeNull();
  expect(await readDocFromLocation()).toMatchObject({ ok: true, shared: false });
});

it('does nothing without a link', async () => {
  await arrive('');
  vi.runAllTimers();
  expect(s().arrival).toBeNull();
  expect(await readDocFromLocation()).toBeNull();
});

it('forgets a link that is still being read when a new flag is started', async () => {
  const waiting = arrive(encodeShare(createFromLayout('saltire')));
  startNewFlag();
  await waiting;
  expect(s().doc).toEqual(openingFlag());
  expect(s().arrival).toBeNull();
});
