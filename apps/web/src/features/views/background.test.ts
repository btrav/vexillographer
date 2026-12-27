// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BACKGROUNDS, paintBackground, type BackgroundId } from './background';

const PLACE = { width: 120, height: 80, ground: 20, ridge: 10 };

/** Everything asked of any canvas while a background is painted. jsdom has no canvas of its own. */
function record(id: BackgroundId, place = PLACE): string[] {
  const log: string[] = [];
  const context = (canvas: HTMLCanvasElement) =>
    new Proxy({ canvas } as Record<string, unknown>, {
      get: (target, key: string) =>
        target[key] ??
        ((...args: unknown[]) => {
          const [first] = args as [{ data?: Uint8ClampedArray } | undefined];
          log.push(`${key} ${first?.data ? first.data.join() : args.filter((a) => typeof a !== 'object').join()}`);
          if (key === 'createImageData') return { data: new Uint8ClampedArray(Number(args[0]) * Number(args[1]) * 4) };
          return { addColorStop: (at: number, color: string) => log.push(`stop ${at} ${color}`) };
        }),
      set: (target, key: string, value) => {
        log.push(`${key} = ${typeof value === 'string' ? value : typeof value}`);
        target[key] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return context(this) as never;
  });
  paintBackground(context(document.createElement('canvas')), id, place, 2);
  return log;
}

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(() => vi.restoreAllMocks());

it('paints each place the same way every time, and each differently', () => {
  const logs = BACKGROUNDS.map(({ id }) => record(id).join('\n'));
  expect(new Set(logs).size).toBe(6);
  expect(BACKGROUNDS.map(({ id }) => record(id).join('\n'))).toEqual(logs);
  // Safari ignores canvas filters.
  expect(logs.join('\n')).not.toMatch(/filter|NaN|undefined/);
});

it('leaves the plain wall to the page, and draws only the line of the floor', () => {
  expect(record('gray').filter((call) => call.startsWith('fillRect'))).toEqual(['fillRect 0,60,120,1']);
  expect(record('gray', { ...PLACE, ground: 0 }).filter((call) => call.startsWith('fillRect'))).toEqual([]);
});

it('keeps the sky darker than white cloth', () => {
  const stops = record('overcast').flatMap((call) => /^stop \S+ #(..)(..)(..)$/.exec(call)?.slice(1) ?? []);
  expect(stops.length).toBeGreaterThan(6);
  expect(Math.max(...stops.map((hex) => parseInt(hex, 16)))).toBeLessThan(240);
});

it('remembers the choice, and starts from gray', async () => {
  const visit = () => {
    vi.resetModules();
    return import('./background');
  };
  const first = await visit();
  expect(first.readBackground()).toBe('gray');
  first.saveBackground('trees');
  expect((await visit()).readBackground()).toBe('trees');
  localStorage.setItem('vexillographer:background', 'moon');
  expect((await visit()).readBackground()).toBe('gray');
});

it('forgets the evening light with the visit, and with the dusk', async () => {
  const visit = () => {
    vi.resetModules();
    return import('./background');
  };
  const first = await visit();
  first.saveBackground('dusk');
  expect(first.readEvening()).toBe(false);
  first.saveEvening(true);
  expect(first.readEvening()).toBe(true);
  first.saveBackground('trees');
  first.saveBackground('dusk');
  expect(first.readEvening()).toBe(false);
  first.saveEvening(true);
  const second = await visit();
  expect(second.readBackground()).toBe('dusk');
  expect(second.readEvening()).toBe(false);
});

it('keeps the choice for the visit when storage is blocked', async () => {
  const { readBackground, saveBackground } = await import('./background');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  saveBackground('dusk');
  expect(readBackground()).toBe('dusk');
});
