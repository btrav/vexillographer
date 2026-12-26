import { CURRENT_VERSION } from './limits';
import { FlagDocSchema, type FlagDoc } from './schema';

export type MigrateResult = { ok: true; doc: FlagDoc } | { ok: false; reason: string };
type Raw = Record<string, unknown>;
/** Turns a document of version N into one of version N + 1. Must not modify its input. */
export type Migration = (doc: Raw) => Raw;

/**
 * Version 0 was never released. It is a toy (tribands only) that keeps the harness exercised:
 *   { v: 0, name?, ratio: [h, w], direction: "h" | "v", colors: [hex, ...] }
 */
const v0ToV1: Migration = (doc) => {
  const [h, w] = Array.isArray(doc.ratio) ? (doc.ratio as unknown[]) : [];
  const colors = Array.isArray(doc.colors) ? (doc.colors as unknown[]) : [];
  return {
    v: 1,
    name: doc.name ?? '',
    ratio: { h, w },
    palette: colors,
    field: {
      type: 'stripes',
      orientation: doc.direction === 'v' ? 'vertical' : 'horizontal',
      count: colors.length,
      colors: colors.map((_, i) => i),
    },
    overlays: [],
    charges: [],
  };
};

/** Keyed by the version each one upgrades from. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = { 0: v0ToV1 };

/** Step a raw document up to `target`. Separate from `migrate` so tests can supply other chains. */
export function upgrade(
  input: unknown,
  migrations: Readonly<Record<number, Migration>>,
  target: number,
): { ok: true; doc: Raw } | { ok: false; reason: string } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, reason: 'This is not a flag document.' };
  }
  let doc = input as Raw;
  const v = doc.v;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) {
    return { ok: false, reason: 'The flag document has no valid version number.' };
  }
  if (v > target) {
    return { ok: false, reason: `This flag was made with a newer version of the tool (version ${v}).` };
  }
  for (let from = v; from < target; from++) {
    const step = Object.hasOwn(migrations, from) ? migrations[from] : undefined;
    if (!step) return { ok: false, reason: `Flag documents of version ${from} can no longer be read.` };
    try {
      doc = step(doc);
    } catch {
      return { ok: false, reason: `The flag document of version ${from} is damaged.` };
    }
  }
  return { ok: true, doc };
}

/** Accept anything (a share link, a saved file), return a valid current document or a reason. */
export function migrate(input: unknown): MigrateResult {
  const upgraded = upgrade(input, MIGRATIONS, CURRENT_VERSION);
  if (!upgraded.ok) return upgraded;
  const parsed = FlagDocSchema.safeParse(upgraded.doc);
  if (parsed.success) return { ok: true, doc: parsed.data };
  const issue = parsed.error.issues[0];
  const where = issue?.path.map(String).join('.') || 'document';
  return { ok: false, reason: `The flag document is not valid (${where}: ${issue?.message ?? 'unknown problem'}).` };
}
