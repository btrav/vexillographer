import { Inflate, strFromU8 } from 'fflate';
import { migrate, type MigrateResult } from '../migrate';
import { ALPHABET, dictionary, isObject, SHARE_FORMAT, SHARE_LIMITS } from './codec';
import { CODED_KEYS, KEYS, WORDS } from './tokens';

// Reading a link needs the validator, which is large. Keep this file out of what a page loads first.

/** Bytes fed to the inflater at a time. Deflate expands at most about 1000 times, so one step stays small. */
const INFLATE_STEP = 256;

const TOO_LONG = 'This link is too long to be a flag.';
const DAMAGED = 'This link is damaged or incomplete.';

const invert = (table: Readonly<Record<string, string>>) => new Map(Object.entries(table).map(([a, b]) => [b, a]));
const keysByCode = invert(KEYS);
const wordsByCode = invert(WORDS);

const decode = (table: Map<string, string>, text: string): string => {
  if (text.startsWith('~')) return text.slice(1);
  const full = table.get(text);
  if (full === undefined) throw new Error('unknown code');
  return full;
};

function unpack(value: unknown, key = '', depth = 0): unknown {
  if (depth > SHARE_LIMITS.depth) throw new Error('too deep');
  if (Array.isArray(value)) return value.map((v) => unpack(v, '', depth + 1));
  if (isObject(value)) {
    // fromEntries defines own properties, so a "__proto__" key stays a plain (and then rejected) key.
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        const full = decode(keysByCode, k);
        return [full, unpack(v, full, depth + 1)];
      }),
    );
  }
  if (typeof value === 'string') {
    if (key === 'palette') return (value.match(/.{1,6}/gs) ?? []).map((c) => `#${c}`);
    if (CODED_KEYS.has(key)) return decode(wordsByCode, value);
  }
  return value;
}

function fromBase64Url(text: string): Uint8Array {
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let bits = 0;
  let held = 0;
  let at = 0;
  for (const ch of text) {
    const n = ALPHABET.indexOf(ch);
    if (n < 0) throw new Error('not base64url');
    held = ((held << 6) | n) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at++] = (held >> bits) & 0xff;
    }
  }
  return out;
}

/** Inflate in small steps and stop as soon as the output passes the limit. Null when it does. */
function inflateLimited(bytes: Uint8Array): Uint8Array | null {
  const out = new Uint8Array(SHARE_LIMITS.json);
  let size = 0;
  let over = false;
  const inflater = new Inflate({ dictionary }, (chunk) => {
    if (size + chunk.length > out.length) over = true;
    else {
      out.set(chunk, size);
      size += chunk.length;
    }
  });
  for (let i = 0; i < bytes.length; i += INFLATE_STEP) {
    inflater.push(bytes.subarray(i, i + INFLATE_STEP), i + INFLATE_STEP >= bytes.length);
    if (over) return null;
  }
  return out.subarray(0, size);
}

/** Read a fragment, with or without its "#". Accepts anything and never throws. */
export function decodeShare(fragment: string): MigrateResult {
  if (typeof fragment !== 'string') return { ok: false, reason: DAMAGED };
  if (fragment.length > SHARE_LIMITS.fragment) return { ok: false, reason: TOO_LONG };
  const match = /^#?(\d{1,4})\.(.+)$/s.exec(fragment);
  if (!match) return { ok: false, reason: DAMAGED };
  const format = Number(match[1]);
  if (format > SHARE_FORMAT) return { ok: false, reason: 'This link was made with a newer version of the tool.' };
  if (format !== SHARE_FORMAT) return { ok: false, reason: DAMAGED };
  let raw: unknown;
  try {
    const bytes = inflateLimited(fromBase64Url(match[2]!));
    if (!bytes) return { ok: false, reason: TOO_LONG };
    raw = unpack(JSON.parse(strFromU8(bytes)));
    // `pack` leaves out empty lists, whatever the schema version.
    if (isObject(raw)) raw = { overlays: [], charges: [], ...raw };
  } catch {
    return { ok: false, reason: DAMAGED };
  }
  try {
    return migrate(raw);
  } catch {
    return { ok: false, reason: DAMAGED };
  }
}
