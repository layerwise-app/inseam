import { blank, fields, type AnyRecord, type Patch } from '~/model/records';
import { toList, type Workspace } from '~/model/workspace';

/** Edits that add everything in a space to another without losing either. */
export function movePatches(from: Workspace, to: Workspace): Patch[] {
  return toList(from).filter(({ record }) => !record.deleted).map(({ kind, record }) => {
    const { id, alts, deleted: _deleted, ...values } = record as AnyRecord & Record<string, unknown>;
    const there = (to[kind] as Record<string, AnyRecord>)[id] as (AnyRecord & Record<string, unknown>) | undefined;
    const patch: Patch = { kind, id, set: { ...values } };
    if (!there) return { ...patch, set: { ...patch.set, ...(alts.length ? { alts } : {}) } };
    // Same record in both places: text that differs is kept twice.
    const empty = blank(kind, id) as unknown as Record<string, unknown>;
    patch.base = Object.fromEntries(Object.keys(fields[kind]).map((f) => [f, empty[f]]));
    for (const [f, v] of Object.entries(values)) {
      if (v === '' || (Array.isArray(v) && !v.length)) delete patch.set[f];
      else if (Array.isArray(v)) {
        const have = (there[f] as unknown[]) ?? [];
        patch.set[f] = [...have, ...v.filter((x) => !have.some((h) => JSON.stringify(h) === JSON.stringify(x)))];
      }
    }
    return patch;
  });
}
