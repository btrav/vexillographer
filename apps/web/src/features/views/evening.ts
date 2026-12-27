import type { FlagDoc } from '@vexillographer/flag-core';
import { linear, recolor, toHex } from './fade';

/**
 * Evening light on the flag, for the Dusk background and only when the visitor asks for it. There is less light,
 * it is cooler, and the eye begins to see with its rods: these are blind to red and sensitive to blue, so reds
 * go dark first (the Purkinje shift) and dark colors run together. An illustration, not a measurement.
 */

/** How much of the light is left. */
const LEFT = 0.3;
/** The share of what is seen that comes from the rods, which know no color. */
const RODS = 0.42;
/** How well the rods see the red, green and blue of a screen. */
const ROD = [0.062, 0.608, 0.33] as const;
/** The tint of the light, and that of what the rods add to the picture. */
const TINT = [0.82, 0.95, 1.1] as const;
const GLOW = [0.82, 0.96, 1.2] as const;
/** The part of the sheen on dark cloth that is left. */
export const EVENING_SHEEN = 0.5;

type Color = readonly [number, number, number];

/** A color of light, each part from 0 to 1, as seen in the evening. An `amount` of 0 leaves it as it is. */
export function evening(color: Color, amount = 1): Color {
  const rods = RODS * (color[0] * ROD[0] + color[1] * ROD[1] + color[2] * ROD[2]);
  const see = (i: 0 | 1 | 2) => color[i] + (LEFT * ((1 - RODS) * color[i] * TINT[i] + rods * GLOW[i]) - color[i]) * amount;
  return [see(0), see(1), see(2)];
}

const vec3 = (color: Color) => `vec3(${color.join()})`;

/** The same for the shader. It takes and returns a color as screens store it. */
export const EVENING_GLSL = /* glsl */ `
  vec3 evening(vec3 stored, float amount) {
    vec3 color = mix(stored / 12.92, pow((stored + 0.055) / 1.055, vec3(2.4)), step(0.04045, stored));
    vec3 seen = ${LEFT} * (${1 - RODS} * color * ${vec3(TINT)} + ${RODS} * dot(color, ${vec3(ROD)}) * ${vec3(GLOW)});
    return mix(stored, mix(seen * 12.92, 1.055 * pow(seen, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, seen)), amount);
  }
`;

const eveningHex = (hex: string): string => toHex(evening(linear(hex) as unknown as Color));

/** The flag for the flat pictures: the far flags and the thumbnail. */
export const inEvening = (doc: FlagDoc): FlagDoc => recolor(doc, eveningHex);

/** Change the points of a picture in place. A flag has few colors, so each is worked out once. */
export function eveningPoints(data: Uint8ClampedArray): void {
  const known = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    const from = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    let to = known.get(from);
    if (to === undefined) known.set(from, (to = parseInt(eveningHex(`#${from.toString(16).padStart(6, '0')}`).slice(1), 16)));
    data[i] = to >> 16;
    data[i + 1] = (to >> 8) & 255;
    data[i + 2] = to & 255;
  }
}
