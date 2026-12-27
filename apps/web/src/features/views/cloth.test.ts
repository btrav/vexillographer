import { getFixture } from '@vexillographer/flag-core';
import { describe, expect, it } from 'vitest';
import { BEAUFORT } from './beaufort';
import { createBreeze, pose } from './breeze';
import { COLUMNS, createCloth, fallOf, lightCloth, shapeCloth } from './cloth';
import { colorless, faded } from './fade';
import { BEHIND, FRONT } from './scene';

const ACROSS = COLUMNS + 1;
const shaped = (aspect: number, wind: number) => {
  const cloth = createCloth(aspect);
  shapeCloth(cloth, pose(wind));
  return cloth;
};
const reach = (aspect: number, wind: number) => Math.max(...shaped(aspect, wind).position.filter((_, i) => i % 3 === 0)) / aspect;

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
    const reaches = [0, 1, 2, 3, 4].map((wind) => reach(1.5, wind));
    expect(reaches).toEqual([...reaches].sort((a, b) => a - b));
    expect(reaches[0]).toBeLessThan(0.35);
    expect(reaches[4]).toBeGreaterThan(0.85);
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
