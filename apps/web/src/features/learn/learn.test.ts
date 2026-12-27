import { createFromLayout, setFimbriation, setLayerColor } from '@vexillographer/flag-core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LAYOUT_GROUPS } from '../../lib/editing';
import { openingFlag, useEditor } from '../../store';
import { useLearn } from '.';
import { CARDS, subjectsOf } from './cards';
import { watchSubjects } from './watchSubjects';

const s = () => useEditor.getState();
const card = () => useLearn.getState().card;
let stop = () => {};

beforeEach(() => {
  vi.useFakeTimers();
  s().load(openingFlag());
  useLearn.getState().setOff(false);
  stop = watchSubjects();
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

it('starts with the principle, then follows the subject, and shows each card once', () => {
  s().setDoc(setLayerColor(s().doc, 'field.0', '#FFFFFF'));
  expect(card()).toBe('recognize');
  s().pickLayout('saltire');
  expect(card()).toBe('recognize');
  vi.advanceTimersByTime(7000);
  s().pickLayout('nordic-cross');
  expect(card()).toBe('crosses');
  useLearn.getState().dismiss();
  vi.advanceTimersByTime(7000);
  s().pickLayout('pall');
  expect(card()).toBeNull();
});

it('stays quiet when turned off, and for undo, renaming and opening a flag', () => {
  s().setDoc({ ...s().doc, name: 'Tea' });
  s().load(createFromLayout('saltire'));
  expect(card()).toBeNull();
  useLearn.getState().setOff(true);
  s().pickLayout('pall');
  expect(card()).toBeNull();
  useLearn.getState().setOff(false);
  s().undo();
  expect(card()).toBeNull();
});

it('can bring up every card', () => {
  const at = (doc = createFromLayout('saltire'), selectedLayerId = 'field.0') => ({ doc, selectedLayerId });
  const saltire = createFromLayout('saltire');
  const canton = createFromLayout('canton');
  const triband = createFromLayout('vertical-triband');
  const found = new Set([
    ...LAYOUT_GROUPS.flatMap((g) => subjectsOf(at(g.ids.includes('saltire') ? triband : saltire), at(createFromLayout(g.ids[0]!)))),
    ...subjectsOf(at(saltire), at(setFimbriation(saltire, 'saltire', { hex: '#111111' }))),
    ...subjectsOf(at(saltire), at({ ...saltire, ratio: { h: 1, w: 2 } })),
    ...subjectsOf(at(saltire), at(setLayerColor(saltire, 'saltire', '#111111'))),
    ...subjectsOf(at(saltire, 'saltire'), at(saltire, 'field.0')),
    ...subjectsOf(at(canton), at(canton, 'canton')),
    ...subjectsOf(at(canton), at(canton, canton.charges[0]!.id)),
    ...subjectsOf(at(triband, 'field.1'), at(triband, 'field.0')),
    ...subjectsOf(at(triband), at(triband, 'field.2')),
  ]);
  expect([...found].sort()).toEqual(Object.keys(CARDS).sort());
});
