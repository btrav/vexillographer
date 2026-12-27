import { getFixture } from '@vexillographer/flag-core';
import { describe, expect, it } from 'vitest';
import { BEAUFORT } from './beaufort';
import { createBreeze, pose } from './breeze';
import { COLUMNS, createCloth, fallOf, lightCloth, shapeCloth } from './cloth';
import { colorless, faded } from './fade';
import { BEHIND, frameScene, FRONT, viewMatrix } from './scene';

const ACROSS = COLUMNS + 1;
const shaped = (aspect: number, wind: number) => {
  const cloth = createCloth(aspect);
  shapeCloth(cloth, pose(wind));
  return cloth;
};
/** How far the cloth reaches from the pole, as a share of its length, averaged over a turn of the waves. */
const reach = (aspect: number, wind: number) => {
  const cloth = createCloth(aspect);
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    shapeCloth(cloth, { wind, wave: (i / 16) * 2 * Math.PI, flutter: i, sway: 3 });
    sum += Math.max(...cloth.position.filter((_, n) => n % 3 === 0)) / aspect;
  }
  return sum / 16;
};

describe('cloth', () => {
  it.each([1, 1.5, 28 / 11])('does not stretch at any wind, at a ratio of %f', (aspect) => {
    const cloth = createCloth(aspect);
    const p = cloth.position;
    for (let wind = 0; wind <= 10.5; wind += 0.5) {
      for (const wave of [0, 2, 4, 6]) {
        shapeCloth(cloth, { wind, wave, flutter: wave * 1.7, sway: wave });
        for (let n = 0; n < p.length / 3; n += ACROSS) {
          let length = 0;
          for (let i = n + 1; i < n + ACROSS; i++) length += Math.hypot(p[i * 3]! - p[i * 3 - 3]!, p[i * 3 + 1]! - p[i * 3 - 2]!, p[i * 3 + 2]! - p[i * 3 - 1]!);
          expect(Math.abs(length / aspect - 1)).toBeLessThan(0.04);
        }
      }
    }
  });

  it('hangs in no wind and reaches further as the wind picks up', () => {
    // From force 3 on it flies at nearly full length.
    const reaches = [0, 1, 2, 3].map((wind) => reach(1.5, wind));
    expect(reaches).toEqual([...reaches].sort((a, b) => a - b));
    expect(reaches[0]).toBeLessThan(0.35);
    expect(reach(1.5, 4)).toBeGreaterThan(0.85);
    expect(fallOf(1, 1.5)).toBeGreaterThan(fallOf(4, 1.5));
  });

  it('stays bright enough to show the colors, from both sides', () => {
    for (const [wind, least] of [[4, 0.6], [10, 0.5]] as const) {
      const cloth = shaped(1.5, wind);
      for (const [turn, side] of [[FRONT, 0], [BEHIND, 1]] as const) {
        lightCloth(cloth, turn);
        const seen = cloth.shade.filter((_, i) => i % 2 === side).sort();
        expect(seen[Math.floor(seen.length * 0.02)]).toBeGreaterThan(least);
        expect(seen[Math.floor(seen.length / 2)]).toBeGreaterThan(0.88);
      }
    }
  });
});

describe('breeze', () => {
  it('keeps the phases running forward and the wind near what was asked', () => {
    const breeze = createBreeze(4);
    let { wave } = breeze.now;
    for (let i = 0; i < 60 * 60; i++) {
      const force = i < 1800 ? 4 : 10;
      breeze.blow(1 / 60, force);
      expect(breeze.now.wave).toBeGreaterThan(wave);
      // Less than three waves a second pass any point.
      expect(breeze.now.wave - wave).toBeLessThan((3 * 2 * Math.PI) / 60);
      wave = breeze.now.wave;
      if (i < 1800 || i > 1920) expect(Math.abs(breeze.now.wind - force)).toBeLessThan(0.7);
    }
  });
  it('knows ten forces', () => expect(BEAUFORT).toHaveLength(10));
});

const brightness = (hex: string) => [1, 3, 5].reduce((sum, at) => sum + parseInt(hex.slice(at, at + 2), 16), 0);

it('fades every color toward pale, never darker, and takes all color out for the gray flag', () => {
  for (const id of ['united-states', 'south-africa']) {
    const doc = getFixture(id)!.doc;
    faded(doc).palette.forEach((hex, i) => expect(brightness(hex)).toBeGreaterThanOrEqual(brightness(doc.palette[i]!)));
    for (const hex of colorless(doc).palette) expect(new Set(hex.match(/[0-9A-F]{2}/g)).size).toBe(1);
  }
});

it.each([1, 1.25, 1.5, 1.9, 2, 28 / 11])('never lets the fly edge be a ruled line for long, at a ratio of %f', (aspect) => {
  const view = viewMatrix(frameScene(aspect, 880, 557), FRONT, 880, 557);
  const { tall } = frameScene(aspect, 880, 557);
  const cloth = createCloth(aspect);
  const p = cloth.position;
  const seen = (n: number): [number, number] => {
    const at = (r: number) => view[r]! * p[n * 3]! + view[r + 4]! * p[n * 3 + 1]! + view[r + 8]! * p[n * 3 + 2]! + view[r + 12]!;
    return [((at(0) / at(3)) * tall * 880) / 557 / 2, ((at(1) / at(3)) * tall) / 2];
  };
  const last = p.length / 3 - 1;
  for (const force of [4, 7, 10]) {
    const breeze = createBreeze(force);
    let [straight, run, longest, deepest] = [0, 0, 0, 0];
    // A minute at 30 frames a second.
    const frames = 60 * 30;
    for (let i = 0; i < frames; i++) {
      breeze.blow(1 / 30, force);
      shapeCloth(cloth, breeze.now);
      const [a, b] = [seen(COLUMNS), seen(last)];
      const [x, y] = [b[0] - a[0], b[1] - a[1]];
      let bow = 0;
      for (let n = COLUMNS; n <= last; n += ACROSS) {
        const c = seen(n);
        bow = Math.max(bow, Math.abs((c[0] - a[0]) * y - (c[1] - a[1]) * x) / Math.hypot(x, y));
      }
      run = bow < 0.05 ? run + 1 : 0;
      if (run) straight++;
      longest = Math.max(longest, run);
      deepest = Math.max(deepest, bow);
    }
    expect(straight / frames, `force ${force}, share`).toBeLessThanOrEqual(0.1);
    expect(longest / 30, `force ${force}, seconds`).toBeLessThanOrEqual(0.6);
    expect(deepest, `force ${force}, depth`).toBeLessThan(0.3);
  }
});
