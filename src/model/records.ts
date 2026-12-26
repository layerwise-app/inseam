import { config, sectionKinds, type SectionKind } from '~/inseam.config';
import type { LetterDoc, Paper, ResumeDoc } from '~/engine/types';
import { cleanText, safeUrl } from './clean';

/**
 * Everything a person writes is a small record. Records are saved 1 field at a
 * time, which is what lets 2 open tabs work without losing text.
 */
export type Alt = { field: string; value: string; at: number };
type Base = { id: string; alts: Alt[]; deleted: boolean };

export type Profile = Base & {
  name: string; headline: string; city: string; email: string; phone: string; street: string;
  links: { label: string; url: string }[];
  /** Writing help the person turned off. */
  helpOff: string[];
};
export type Entry = Base & {
  kind: SectionKind; title: string; org: string; place: string; start: string; end: string;
  order: number; prev: string; changedAt: number;
};
export type Line = Base & {
  entryId: string; text: string; note: string; order: number; prev: string; changedAt: number;
};
export type Version = Base & {
  name: string; headline: string; jobAdId: string; order: number;
  /** Where the tape is pulled to, in pages: 1 is the whole first page. */
  tape: number;
  contacts: string[]; sections: string[]; createdAt: number; seenAt: number;
  letterDate: string; letterTo: string; letterBody: string; letterClosing: string;
};
/** Shares its id with the version it dresses. */
export type StyleChoice = Base & { style: string; paper: Paper };
/** What 1 version does with 1 line or entry. Its id is `version:item`. */
export type Cut = Base & {
  versionId: string; itemId: string; out: boolean;
  /** Low numbers stay on the page longest. */
  rank: number | null;
  /** Place within its entry, for this version only. */
  pos: number | null;
  seenAt: number;
};
export type JobAd = Base & { title: string; org: string; text: string };
export type SentCopy = Base & {
  versionId: string; to: string; sentAt: number; style: string; paper: Paper;
  doc: ResumeDoc | null; letter: LetterDoc | null;
};
export type PersonalPage = Base & {
  /** Set only by the server, through `savePageAddress`. */
  name: string; on: boolean;
  versionId: string; style: string; intro: string; shows: string[]; searchable: boolean;
};
export type Photo = Base & {
  role: 'portrait' | 'work'; alt: string; caption: string; w: number; h: number; order: number;
  /** Where the file is: `stored` on the server, `local` in this browser, or a path in `public/`. */
  src: string;
};

export type Records = {
  profile: Profile; entry: Entry; line: Line; version: Version; style: StyleChoice; cut: Cut;
  jobAd: JobAd; sent: SentCopy; page: PersonalPage; photo: Photo;
};
export type Kind = keyof Records;
export type AnyRecord = Records[Kind];
export type Patch = {
  kind: Kind; id: string;
  set: Record<string, unknown>;
  /** What the changed fields said when this edit began. */
  base?: Record<string, unknown>;
};

type Field =
  | { t: 'text'; max: number; keep?: boolean }
  | { t: 'id' } | { t: 'num' } | { t: 'numOrNull' } | { t: 'bool' }
  | { t: 'one'; of: readonly string[] }
  | { t: 'list'; max: number } | { t: 'links' } | { t: 'json'; max: number };

/** `keep` marks text that is never overwritten without keeping both. */
const text = (max: number): Field => ({ t: 'text', max, keep: true });
const plain = (max: number): Field => ({ t: 'text', max });
const num: Field = { t: 'num' };
const id: Field = { t: 'id' };
const paper: Field = { t: 'one', of: ['letter', 'a4'] };

export const fields: { [K in Kind]: Record<Exclude<keyof Records[K], keyof Base>, Field> } = {
  profile: { name: text(120), headline: text(200), city: text(120), email: text(200), phone: text(60), street: text(200), links: { t: 'links' }, helpOff: { t: 'list', max: 20 } },
  entry: { kind: { t: 'one', of: sectionKinds }, title: text(200), org: text(200), place: text(120), start: text(40), end: text(40), order: num, prev: plain(1000), changedAt: num },
  line: { entryId: id, text: text(config.limits.lineChars), note: text(1000), order: num, prev: plain(1000), changedAt: num },
  version: { name: text(120), headline: text(200), jobAdId: id, order: num, tape: num, contacts: { t: 'list', max: 12 }, sections: { t: 'list', max: 12 }, createdAt: num, seenAt: num, letterDate: text(80), letterTo: text(400), letterBody: text(config.limits.letterChars), letterClosing: text(200) },
  style: { style: plain(40), paper },
  cut: { versionId: id, itemId: id, out: { t: 'bool' }, rank: { t: 'numOrNull' }, pos: { t: 'numOrNull' }, seenAt: num },
  jobAd: { title: text(200), org: text(200), text: text(config.limits.jobAdChars) },
  sent: { versionId: id, to: plain(200), sentAt: num, style: plain(40), paper, doc: { t: 'json', max: 120_000 }, letter: { t: 'json', max: 40_000 } },
  page: { name: plain(30), on: { t: 'bool' }, versionId: id, style: plain(40), intro: text(1200), shows: { t: 'list', max: 20 }, searchable: { t: 'bool' } },
  photo: { role: { t: 'one', of: ['portrait', 'work'] }, alt: text(300), caption: text(300), w: num, h: num, order: num, src: plain(200) }
};
export const kinds = Object.keys(fields) as Kind[];

const fallback: { [K in Kind]?: Record<string, unknown> } = {
  version: { tape: 1, contacts: ['city', 'phone', 'email', 'links'] },
  page: { shows: ['headline', 'city', 'links', 'photos'], searchable: true },
  entry: { kind: 'work' }
};

export function blank<K extends Kind>(kind: K, recordId: string): Records[K] {
  const out: Record<string, unknown> = { id: recordId, alts: [], deleted: false };
  for (const [name, f] of Object.entries(fields[kind]) as [string, Field][]) {
    out[name] = f.t === 'num' ? 0 : f.t === 'numOrNull' ? null : f.t === 'bool' ? false : f.t === 'list' || f.t === 'links' ? [] : f.t === 'json' ? null : f.t === 'one' ? f.of[0] : '';
  }
  return { ...out, ...fallback[kind] } as Records[K];
}

const idOk = (v: unknown): v is string => typeof v === 'string' && /^[\w:.-]{1,90}$/.test(v);

function cleanField(f: Field, v: unknown): unknown {
  switch (f.t) {
    case 'text': return typeof v === 'string' ? cleanText(v).slice(0, f.max) : undefined;
    case 'id': return v === '' || idOk(v) ? v : undefined;
    case 'num': return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
    case 'numOrNull': return v === null || (typeof v === 'number' && Number.isFinite(v)) ? v : undefined;
    case 'bool': return typeof v === 'boolean' ? v : undefined;
    case 'one': return f.of.includes(v as string) ? v : undefined;
    case 'list': return Array.isArray(v) && v.every(idOk) ? v.slice(0, f.max) : undefined;
    case 'links': return Array.isArray(v)
      ? v.slice(0, 8).map((l) => ({ label: cleanText(String(l?.label ?? '')).slice(0, 80), url: safeUrl(String(l?.url ?? '')).slice(0, 500) }))
      : undefined;
    case 'json': return v === null || (typeof v === 'object' && JSON.stringify(v).length <= f.max) ? v : undefined;
  }
}

/** Drops anything a patch shouldn't contain. Runs in the browser and on the server. */
export function cleanPatch(p: unknown): Patch | null {
  if (!p || typeof p !== 'object') return null;
  const { kind, id: recordId, set, base } = p as Patch;
  if (typeof kind !== 'string' || !Object.hasOwn(fields, kind) || !idOk(recordId) || !set || typeof set !== 'object') return null;
  const spec = fields[kind] as Record<string, Field>;
  const pick = (from: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(from)) {
      if (name === 'deleted' && typeof value === 'boolean') out.deleted = value;
      else if (name === 'alts' && Array.isArray(value)) {
        out.alts = value.slice(0, 20).filter((a) => a && typeof a.value === 'string' && Object.hasOwn(spec, a.field))
          .map((a) => ({ field: String(a.field), value: cleanText(a.value).slice(0, 20000), at: Number(a.at) || 0 }));
      } else if (Object.hasOwn(spec, name)) {
        const v = cleanField(spec[name]!, value);
        if (v !== undefined) out[name] = v;
      }
    }
    return out;
  };
  return { kind, id: recordId, set: pick(set), ...(base && typeof base === 'object' ? { base: pick(base) } : {}) };
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * Lays 1 edit over the saved record. If somebody else changed the same text
 * since this edit began, the saved text stays and the new text is kept beside
 * it, so neither is lost.
 */
export function applyPatch<K extends Kind>(current: Records[K] | undefined, patch: Patch, now = Date.now()): Records[K] {
  const kind = patch.kind as K;
  const next = structuredClone(current ?? blank(kind, patch.id)) as Records[K] & Record<string, unknown>;
  if (kind === 'sent' && current) {
    // What was sent stays as it was sent.
    if (typeof patch.set.deleted === 'boolean') next.deleted = patch.set.deleted;
    return next;
  }
  const spec = fields[kind] as Record<string, Field>;
  const touchesText = Object.keys(patch.set).some((f) => spec[f]?.t === 'text' && 'keep' in spec[f]!);
  if (current && patch.set.deleted === true && patch.base) {
    const changedSince = Object.entries(patch.base).some(([f, v]) => f in spec && !same((current as Record<string, unknown>)[f], v));
    if (changedSince) return next;
  }
  for (const [name, value] of Object.entries(patch.set)) {
    if (name === 'deleted') { next.deleted = value as boolean; continue; }
    if (name === 'alts') { (next as Base).alts = value as Alt[]; continue; }
    const f = spec[name];
    if (!f) continue;
    const saved = (next as Record<string, unknown>)[name];
    const keeps = f.t === 'text' && 'keep' in f && f.keep;
    const conflict = current && keeps && patch.base && name in patch.base && !same(saved, patch.base[name]) && !same(saved, value) && saved !== '';
    if (conflict) {
      if (value !== '' && !next.alts.some((a) => a.field === name && a.value === value))
        (next as Base).alts = [...next.alts, { field: name, value: value as string, at: now }];
    } else (next as Record<string, unknown>)[name] = value;
  }
  if (next.deleted && touchesText && patch.set.deleted === undefined) next.deleted = false;
  return next;
}

export const cutId = (versionId: string, itemId: string) => `${versionId}:${itemId}`;
export const newId = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return [...bytes].map((b) => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-5);
};
