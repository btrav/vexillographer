import { PALETTE, tinctureOf } from '@vexillographer/flag-core';

const swatchOf = (hex: string) => PALETTE.find((s) => s.hex === hex.toUpperCase());

/** Everyday name in lower case: "dark green". Custom colors get the nearest everyday name, "gray" and "pink" included. */
export const colorName = (hex: string): string => tinctureOf(hex).colorName;
/** "blue", or "a custom color close to blue". */
export const describeColor = (hex: string): string =>
  swatchOf(hex) ? colorName(hex) : `a custom color close to ${colorName(hex)}`;
export const capitalized = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);
export const withArticle = (word: string): string => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

/** Accepts "#0039A6", "0039a6" and "#03a". Returns #RRGGBB, or null. */
export function parseHex(text: string): string | null {
  const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())?.[1];
  if (!digits) return null;
  const six = digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits;
  return `#${six.toUpperCase()}`;
}
export const toRgb = (hex: string): string => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');
