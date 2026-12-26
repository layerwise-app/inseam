import { and, count, eq, inArray, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '~/db/schema';
import { config } from '~/inseam.config';
import { applyPatch, blank, cleanPatch, fields, kinds, type AnyRecord, type Kind, type Patch } from '~/model/records';
import type { RecordList } from '~/model/workspace';

/**
 * Reads and writes 1 person's records. Every query here is limited to the
 * `userId` it is given, which always comes from the session.
 */
export type Db = Pick<DrizzleD1Database, 'select' | 'insert' | 'update' | 'delete' | 'batch'>;

export const tables = {
  profile: schema.profile, entry: schema.entry, line: schema.line, version: schema.version, style: schema.style,
  cut: schema.cut, jobAd: schema.jobAd, sent: schema.sent, page: schema.page, photo: schema.photo
};
// The tables share their key columns, so 1 of them can stand in for all.
const tableOf = (kind: Kind) => tables[kind] as unknown as typeof schema.line;

/** Fields a browser may read but only the server may write. */
const serverOnly: Partial<Record<Kind, string[]>> = { page: ['name', 'on'], photo: ['src', 'w', 'h'] };

function toRecord(kind: Kind, row: Record<string, unknown>): AnyRecord {
  const out: Record<string, unknown> = { id: row.id, alts: row.alts, deleted: row.deleted };
  for (const name of Object.keys(fields[kind])) out[name] = row[name] ?? (blank(kind, 'x') as unknown as Record<string, unknown>)[name];
  return out as unknown as AnyRecord;
}

export async function pullAll(db: Db, userId: string): Promise<RecordList> {
  const lists = await Promise.all(kinds.map(async (kind) => {
    const t = tableOf(kind);
    const rows = await db.select().from(t).where(eq(t.userId, userId));
    return rows.map((row) => ({ kind, record: toRecord(kind, row) }));
  }));
  return lists.flat();
}

export async function pushPatches(db: Db, userId: string, input: unknown): Promise<RecordList> {
  if (!Array.isArray(input) || input.length > 500) throw new Error('Too many changes at once.');
  const patches = input.map(cleanPatch).filter((p): p is Patch => !!p);
  const totals = await Promise.all(kinds.map((k) => db.select({ n: count() }).from(tableOf(k)).where(eq(tableOf(k).userId, userId))));
  let room = config.limits.records - totals.reduce((sum, [t]) => sum + (t?.n ?? 0), 0);

  const groups = new Map<string, Patch[]>();
  for (const p of patches) {
    for (const f of serverOnly[p.kind] ?? []) delete p.set[f];
    const key = `${p.kind}|${p.id}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  let waiting = [...groups.values()];
  const done: RecordList = [];
  for (let attempt = 0; attempt < 5 && waiting.length; attempt++) {
    const saved = new Map<string, Record<string, unknown>>();
    for (const kind of kinds) {
      const ids = waiting.filter((g) => g[0]!.kind === kind).map((g) => g[0]!.id);
      const t = tableOf(kind);
      for (let i = 0; i < ids.length; i += 80) {
        const rows = await db.select().from(t).where(and(eq(t.userId, userId), inArray(t.id, ids.slice(i, i + 80))));
        for (const row of rows) saved.set(`${kind}|${row.id}`, row);
      }
    }
    const writes: { group: Patch[]; record: AnyRecord; run: any }[] = [];
    for (const group of waiting) {
      const { kind, id } = group[0]!;
      const t = tableOf(kind);
      const row = saved.get(`${kind}|${id}`);
      let record = row ? toRecord(kind, row) : undefined;
      if (!record) {
        // A photo's row starts with its upload.
        if (kind === 'photo') continue;
        if (room-- <= 0) throw new Error('This account is full. Delete some old versions first.');
      }
      for (const p of group) record = applyPatch(record as never, p) as AnyRecord;
      const values = { ...record } as Record<string, unknown>;
      for (const f of serverOnly[kind] ?? []) delete values[f];
      delete values.id;
      writes.push({
        group, record: record!,
        run: row
          ? db.update(t).set({ ...values, rev: sql`${t.rev} + 1` } as never).where(and(eq(t.userId, userId), eq(t.id, id), eq(t.rev, row.rev as number))).returning({ id: t.id })
          : db.insert(t).values({ ...values, id, userId } as never).onConflictDoNothing().returning({ id: t.id })
      });
    }
    waiting = [];
    for (let i = 0; i < writes.length; i += 50) {
      const part = writes.slice(i, i + 50);
      const results = (await db.batch(part.map((w) => w.run) as never)) as unknown as unknown[][];
      part.forEach((w, j) => {
        // No row came back: somebody saved in between, so read again and merge.
        if (results[j]?.length) done.push({ kind: w.group[0]!.kind, record: w.record });
        else waiting.push(w.group);
      });
    }
  }
  if (waiting.length) throw new Error('Too many saves at once. Try again.');
  return done;
}
