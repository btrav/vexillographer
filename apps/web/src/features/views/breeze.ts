import type { Moment } from './cloth';

/**
 * How fast waves pass a point, in turns per second, at forces 0 to 11. Slower than real wind at the top end: light
 * that swings more than three times a second can harm, so only a strip at the fly may do so, and only in a gale.
 */
const PACE = [0.05, 0.12, 0.5, 1, 1.4, 1.65, 1.85, 2.05, 2.15, 2.2, 2.2, 2.2];
const TAU = Math.PI * 2;

/**
 * The moment to show when nothing moves: one where the cloth hangs and flies well at every force. Above force 7 it is
 * a little later, because the shorter waves would fold the fly over itself.
 */
export const pose = (wind: number): Moment => ({
  wind,
  wave: 5.84 + 0.42 * Math.min(3, Math.max(0, wind - 7)),
  flutter: 12,
  sway: 3.1,
});

export interface Breeze {
  readonly now: Moment;
  /** Let `dt` seconds pass at a wind that wanders around `force`. */
  blow(dt: number, force: number): void;
  /** Go to `force` at once, without gusts, and leave the waves where they are. */
  settle(force: number): void;
}

export function createBreeze(force: number): Breeze {
  const now = pose(force);
  let base = force;
  let clock = 0;
  return {
    now,
    blow(dt, target) {
      clock += dt;
      base += (target - base) * (1 - Math.exp(-3.5 * dt));
      // Turns that never line up, so that no gust repeats.
      const gust = 0.32 * Math.sin((TAU * clock) / 7.3) + 0.28 * Math.sin((TAU * clock) / 4.9 + 1.7) * Math.sin((TAU * clock) / 23);
      // In light air a breath lifts the cloth every ten seconds or so, and lets it fall again.
      const breath = Math.max(0, 2 - base) * 0.75 * Math.max(0, Math.sin((TAU * clock) / 10.3)) ** 4;
      now.wind = base + gust * Math.min(1, base / 2) + breath;
      const step = Math.floor(now.wind);
      const pace = PACE[step]! + (PACE[step + 1]! - PACE[step]!) * (now.wind - step);
      now.wave += TAU * pace * dt;
      now.flutter += TAU * 0.7 * pace * dt;
      now.sway += (TAU / 5) * dt;
    },
    settle(target) {
      base = now.wind = target;
    },
  };
}
