export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** A part name in the middle of a sentence. "Nordic" keeps its capital. */
export const lower = (term: string): string => (/^(Nordic|Canadian|Spanish) /.test(term) ? term : term.charAt(0).toLowerCase() + term.slice(1));

/** "a red" / "an orange". */
export const an = (s: string): string => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;

/** "a", "a and b", "a, b and c". */
export const list = (items: readonly string[]): string =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const SMALL = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** 0 to 100 in words. */
export const numberWord = (n: number): string => {
  if (n < 20) return SMALL[n]!;
  if (n >= 100) return n === 100 ? 'one hundred' : String(n);
  return TENS[Math.floor(n / 10)]! + (n % 10 ? `-${SMALL[n % 10]}` : '');
};

export const unique = <T,>(items: readonly T[]): T[] => [...new Set(items)];
