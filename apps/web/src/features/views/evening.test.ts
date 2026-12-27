import { hexToOklab } from '@vexillographer/flag-core';
import { expect, it } from 'vitest';
import { evening, eveningPoints } from './evening';
import { linear, toHex } from './fade';

type Color = [number, number, number];
const at = (hex: string) => linear(hex) as Color;
const bright = ([r, g, b]: readonly number[]) => 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
/** The share of its brightness that a color keeps. */
const kept = (hex: string) => bright(evening(at(hex))) / bright(at(hex));

it('takes more from red than from blue', () => {
  expect(kept('#CE1126')).toBeLessThan(0.7 * kept('#0039A6'));
  expect(kept('#FF0000')).toBeLessThan(0.7 * kept('#0000FF'));
});

it('leaves white the lightest and black black', () => {
  expect(evening([0, 0, 0])).toEqual([0, 0, 0]);
  const white = bright(evening([1, 1, 1]));
  expect(white).toBeLessThan(0.4);
  const steps = [0, 51, 102, 153, 204, 255].map((v) => v.toString(16).padStart(2, '0'));
  for (const r of steps) for (const g of steps) for (const b of steps) {
    if (r + g + b === 'ffffff') continue;
    const seen = evening(at(`#${r}${g}${b}`));
    expect(bright(seen)).toBeLessThan(white);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
  }
});

it('brings dark colors together', () => {
  const apart = (a: string, b: string) => Math.hypot(...hexToOklab(a).map((v, i) => v - hexToOklab(b)[i]!));
  const seen = (hex: string) => toHex(evening(at(hex)));
  const dark = ['#0B1F4B', '#111111', '#14532D', '#7A1F2B'];
  for (const a of dark) for (const b of dark) if (a < b) expect(apart(seen(a), seen(b))).toBeLessThan(0.8 * apart(a, b));
});

it('changes nothing when it is off', () => {
  for (const color of [[0.2, 0.4, 0.9], [1, 1, 1], [0, 0, 0]] as Color[]) expect(evening(color, 0)).toEqual(color);
});

it('changes the points of a picture the same way, and not how solid they are', () => {
  const data = new Uint8ClampedArray([206, 17, 38, 255, 0, 0, 0, 128, 206, 17, 38, 10]);
  eveningPoints(data);
  const red = [1, 3, 5].map((i) => parseInt(toHex(evening(at('#CE1126'))).slice(i, i + 2), 16));
  expect([...data]).toEqual([...red, 255, 0, 0, 0, 128, ...red, 10]);
});
