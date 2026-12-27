import { createFromLayout, setHidden } from '@vexillographer/flag-core';
import { expect, it } from 'vitest';
import { wallLabel } from './wallLabel';

it('names the layout and each color once', () => {
  expect(wallLabel(createFromLayout('vertical-triband'))).toEqual({ layout: 'Vertical triband', medium: 'Blue, yellow and red on screen' });
  expect(wallLabel(createFromLayout('horizontal-triband', ['#CE1126', '#FFFFFF', '#CE1126'])).medium).toBe('Red and white on screen');
});

it('leaves out hidden parts, and has a word for a flag without a layout', () => {
  const saltire = createFromLayout('saltire', ['#0039A6', '#FFFFFF']);
  expect(wallLabel(setHidden(saltire, 'saltire', true)).medium).toBe('Blue on screen');
  expect(wallLabel({ ...saltire, overlays: [] })).toEqual({ layout: 'Plain field', medium: 'Blue on screen' });
});
