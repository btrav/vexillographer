import { ANYWHERE, EXCEPTIONS, NUMBER_CODES, PHRASES, PROFANITY, SLURS } from './nameTerms';

export type NameCheck = { ok: true } | { ok: false };

/** Letters that NFKD does not take apart. */
const LETTERS: Readonly<Record<string, string>> = { ł: 'l', ø: 'o', đ: 'd', ħ: 'h', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe' };
/** Cyrillic and Greek letters that pass for Latin ones. Used only inside words that also have Latin letters. */
const LOOKALIKES: Readonly<Record<string, string>> = {
  а: 'a', в: 'b', с: 'c', е: 'e', н: 'h', і: 'i', ј: 'j', к: 'k', м: 'm', о: 'o', р: 'p', ѕ: 's', т: 't', у: 'y', х: 'x', г: 'r', и: 'n',
  α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x',
};
const LEET: Readonly<Record<string, string>> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '€': 'e', '+': 't',
};

const replaceAll = (s: string, table: Readonly<Record<string, string>>): string => [...s].map((ch) => table[ch] ?? ch).join('');

function normalize(name: string): string {
  const plain = name
    .normalize('NFKD')
    .replace(/[\p{M}\p{Cf}]/gu, '')
    .toLowerCase();
  return replaceAll(plain, LETTERS).replace(/[\p{L}\p{N}]+/gu, (word) => (/[a-z]/.test(word) ? replaceAll(word, LOOKALIKES) : word));
}

/** The readings to test: digits as separators, digits as letters (1 as i, then as l), and s p a c e d letters joined. */
function readings(name: string): string[] {
  const text = normalize(name).replace(ALLOWED, ' ');
  const base = [text, replaceAll(text, LEET), replaceAll(text, { ...LEET, '1': 'l', '!': 'l', '|': 'l' })];
  const joined = base.map((s) =>
    s.replace(/(?<![\p{L}\p{N}])[a-z](?:[^\p{L}\p{N}]+[a-z](?![\p{L}\p{N}])){2,}/gu, (run) => run.replace(/[^a-z]/g, '')),
  );
  return [...new Set([...base, ...joined])];
}

/** "asshole" becomes a(aa+)?s{2,}h(hh+)?... so that a stretched letter matches but a doubled one does not. */
const stretch = (term: string): string =>
  term.replace(/([a-z])\1*| /g, (run, letter?: string) => {
    if (!letter) return '[^\\p{L}]*';
    return run.length > 1 ? `${letter}{${run.length},}` : `${letter}(?:${letter}{2,})?`;
  });
const START = '(?<!\\p{L})';
const END = '(?!\\p{L})';
const anyOf = (terms: readonly string[]) => `(?:${terms.map(stretch).join('|')})`;

const PATTERNS: readonly RegExp[] = [
  `${START}${anyOf(SLURS)}[sz]?${END}`,
  `${START}${anyOf(PROFANITY)}(?:s|z|es|ed|er|ers|ing|y)?${END}`,
  `${START}${anyOf(PHRASES)}${END}`,
  anyOf(ANYWHERE),
].map((source) => new RegExp(source, 'u'));
const ALLOWED = new RegExp(`${START}(?:${EXCEPTIONS.join('|')})${END}`, 'gu');
const CODES = NUMBER_CODES.map(([a, b]) => new RegExp(`(?<!\\d)${a}[^\\p{L}\\d]*${b}(?!\\d)`, 'u'));

/**
 * Whether a flag name (or a dry line) is fit to show to other people. Says only yes or no, so that the
 * interface cannot repeat which word it was. An empty name is fine.
 */
export function checkName(name: string): NameCheck {
  const bad = CODES.some((re) => re.test(normalize(name))) || readings(name).some((s) => PATTERNS.some((re) => re.test(s)));
  return { ok: !bad };
}
