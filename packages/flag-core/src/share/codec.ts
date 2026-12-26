import { deflateSync, strToU8 } from 'fflate';
import type { FlagDoc } from '../schema';
import { CODED_KEYS, DICTIONARY, KEYS, WORDS } from './tokens';

/**
 * Writing links; `decode.ts` reads them.
 *
 * Link format: `<format>.<payload>`. The payload is the document with short property names, as JSON,
 * deflated with a preset dictionary, in base64url. The format number covers only this packing. The document carries its own
 * schema version, which `migrate` brings up to date.
 */
export const SHARE_FORMAT = 1;

export const SHARE_LIMITS = {
  /** Characters in a fragment. */
  fragment: 16_000,
  /** Bytes of JSON after inflating. */
  json: 32_768,
  /** Nesting of the document. A real one needs four levels. */
  depth: 12,
} as const;

export const dictionary = strToU8(DICTIONARY);

const keyCodes = new Map(Object.entries(KEYS));
const wordCodes = new Map(Object.entries(WORDS));
const code = (table: Map<string, string>, text: string): string => table.get(text) ?? `~${text}`;
export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-f]{6}$/i;

function pack(value: unknown, key = ''): unknown {
  if (Array.isArray(value)) {
    if (key === 'palette' && value.every((c) => typeof c === 'string' && HEX.test(c))) {
      return value.map((c: string) => c.slice(1)).join('');
    }
    return value.map((v) => pack(v));
  }
  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k, v]) => v !== undefined && !((k === 'overlays' || k === 'charges') && Array.isArray(v) && !v.length))
        .map(([k, v]) => [code(keyCodes, k), pack(v, k)]),
    );
  }
  if (typeof value === 'string' && CODED_KEYS.has(key)) return code(wordCodes, value);
  return value;
}

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const left = bytes.length - i;
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += ALPHABET[n >> 18]! + ALPHABET[(n >> 12) & 63]!;
    if (left > 1) out += ALPHABET[(n >> 6) & 63]!;
    if (left > 2) out += ALPHABET[n & 63]!;
  }
  return out;
}

/** The fragment for a share link, without the "#". The same document always gives the same text. */
export function encodeShare(doc: FlagDoc): string {
  return `${SHARE_FORMAT}.${toBase64Url(deflateSync(strToU8(JSON.stringify(pack(doc))), { level: 9, dictionary }))}`;
}

/** Whether a fragment is meant as a share link at all, damaged or not. */
export const looksLikeShare = (fragment: string): boolean => /^#?\d+\./.test(fragment);
