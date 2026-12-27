import { expect, it } from 'vitest';
import { shrink } from './draw';

it('averages blocks of points and leaves empty points out of the color', () => {
  // Two blocks side by side: one half red and half empty, one empty.
  const large = { width: 4, height: 2, data: new Uint8ClampedArray(32) };
  for (const n of [0, 4]) large.data.set([200, 40, 0, 255], n * 4);
  const small = { width: 2, height: 1, data: new Uint8ClampedArray(8) };
  shrink(large, small, 2);
  expect([...small.data]).toEqual([200, 40, 0, 128, 0, 0, 0, 0]);
});
