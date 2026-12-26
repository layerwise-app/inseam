import { config, sectionKinds, type SectionKind } from '~/inseam.config';
import type { DocContact, DocSection, LetterDoc, ResumeDoc } from '~/engine/types';
import { longDate } from '~/engine/dates';
import { showUrl } from './clean';
import { blank, cutId, type AnyRecord, type Cut, type Entry, type Kind, type Line, type Records, type Version } from './records';

/** Everything 1 person has written, by kind and id. */
export type Workspace = { [K in Kind]: Record<string, Records[K]> };

export const emptyWorkspace = (): Workspace => ({
  profile: {}, entry: {}, line: {}, version: {}, style: {}, cut: {}, jobAd: {}, sent: {}, page: {}, photo: {}
});

export type RecordList = { kind: Kind; record: AnyRecord }[];
export function fromList(list: RecordList): Workspace {
  const ws = emptyWorkspace();
  for (const { kind, record } of list) (ws[kind] as Record<string, AnyRecord>)[record.id] = record;
  return ws;
}
export const toList = (ws: Workspace): RecordList =>
  (Object.keys(ws) as Kind[]).flatMap((kind) => Object.values(ws[kind]).map((record) => ({ kind, record: record as AnyRecord })));

const live = <T extends { deleted: boolean }>(all: Record<string, T>) => Object.values(all).filter((r) => !r.deleted);
const byOrder = <T extends { order: number; id: string }>(a: T, b: T) => a.order - b.order || (a.id < b.id ? -1 : 1);

export const getProfile = (ws: Workspace) => ws.profile.me ?? blank('profile', 'me');
export const getPage = (ws: Workspace) => ws.page.me ?? blank('page', 'me');
export const getStyleChoice = (ws: Workspace, versionId: string) => ws.style[versionId] ?? blank('style', versionId);
export const getVersions = (ws: Workspace) => live(ws.version).sort(byOrder);
export const getEntries = (ws: Workspace) =>
  live(ws.entry).sort((a, b) => sectionKinds.indexOf(a.kind) - sectionKinds.indexOf(b.kind) || byOrder(a, b));
export const getPhotos = (ws: Workspace) => live(ws.photo).sort(byOrder);
export const getSent = (ws: Workspace) => live(ws.sent).sort((a, b) => b.sentAt - a.sentAt);

const lineCache = new WeakMap<object, Map<string, Line[]>>();
export function getLines(ws: Workspace, entryId: string): Line[] {
  let map = lineCache.get(ws.line);
  if (!map) {
    map = new Map();
    for (const l of live(ws.line).sort(byOrder)) map.set(l.entryId, [...(map.get(l.entryId) ?? []), l]);
    lineCache.set(ws.line, map);
  }
  return map.get(entryId) ?? [];
}
/** Every line that belongs to an entry that still exists. */
export const allLines = (ws: Workspace) => getEntries(ws).flatMap((e) => getLines(ws, e.id));

export const getCut = (ws: Workspace, v: string, item: string): Cut | undefined => {
  const c = ws.cut[cutId(v, item)];
  return c && !c.deleted ? c : undefined;
};

export function versionSections(version: Version): SectionKind[] {
  const own = version.sections.filter((s): s is SectionKind => sectionKinds.includes(s as SectionKind));
  return [...own, ...sectionKinds.filter((s) => !own.includes(s))];
}

/** An entry's lines in the order this version shows them. */
export function linesFor(ws: Workspace, version: Version, entryId: string): Line[] {
  const lines = getLines(ws, entryId);
  const place = (l: Line, i: number) => getCut(ws, version.id, l.id)?.pos ?? i;
  return lines.map((l, i) => [l, place(l, i)] as const).sort((a, b) => a[1] - b[1]).map(([l]) => l);
}

/**
 * The order lines hold their place: first is the last to go. A person can set
 * it. Until then, recent jobs and first lines matter most.
 */
export function keepOrder(ws: Workspace, version: Version): Line[] {
  const base: Record<SectionKind, number> = { summary: -20, license: -6, work: 0, education: 4, skills: 1, volunteer: 8, other: 12 };
  const scored: { line: Line; rank: number; n: number }[] = [];
  const seen: Partial<Record<SectionKind, number>> = {};
  const decided = Object.values(ws.cut).some((c) => c.versionId === version.id && c.rank !== null && !c.deleted);
  for (const entry of getEntries(ws)) {
    const e = seen[entry.kind] ?? 0;
    seen[entry.kind] = e + 1;
    let before: number | null = null;
    getLines(ws, entry.id).forEach((line, i) => {
      const own = getCut(ws, version.id, line.id)?.rank ?? null;
      const usual = base[entry.kind] + i * 3 + e * 2;
      const rank: number = own ?? (decided && before !== null ? before + 0.5 : usual);
      before = rank;
      scored.push({ line, rank, n: scored.length });
    });
  }
  return scored.sort((a, b) => a.rank - b.rank || a.n - b.n).map((s) => s.line);
}

export const isOut = (ws: Workspace, version: Version, item: Line | Entry) =>
  getCut(ws, version.id, item.id)?.out ?? false;

export function contactsFor(ws: Workspace, version: Version): DocContact[] {
  const p = getProfile(ws);
  const on = new Set(version.contacts);
  const out: DocContact[] = [];
  if (on.has('street') && p.street) out.push({ id: 'street', text: p.street });
  if (on.has('city') && p.city) out.push({ id: 'city', text: p.city });
  if (on.has('phone') && p.phone) out.push({ id: 'phone', text: p.phone, href: `tel:${p.phone.replace(/[^\d+]/g, '')}` });
  if (on.has('email') && p.email) out.push({ id: 'email', text: p.email, href: `mailto:${p.email}` });
  if (on.has('links')) p.links.forEach((l, i) => l.url && out.push({ id: `link${i}`, text: l.label || showUrl(l.url), href: l.url }));
  return out;
}

/** The words of 1 version, leaving out `off` and what the person left out. */
export function buildDoc(ws: Workspace, version: Version, off?: ReadonlySet<string>): ResumeDoc {
  const p = getProfile(ws);
  const entries = getEntries(ws);
  const sections: DocSection[] = [];
  for (const kind of versionSections(version)) {
    const list = entries.filter((e) => e.kind === kind && !isOut(ws, version, e)).map((e) => ({
      id: e.id, title: e.title, org: e.org, place: e.place, start: e.start, end: e.end,
      lines: linesFor(ws, version, e.id).filter((l) => l.text.trim() && !off?.has(l.id) && !isOut(ws, version, l)).map((l) => ({ id: l.id, text: l.text }))
    })).filter((e) => e.lines.length || e.title || e.org);
    if (list.length) sections.push({ kind, label: config.sections[kind], entries: list });
  }
  return { name: p.name, headline: version.headline || p.headline, contacts: contactsFor(ws, version), sections };
}

export function buildLetter(ws: Workspace, version: Version): LetterDoc {
  const p = getProfile(ws);
  return {
    name: p.name, headline: version.headline || p.headline, contacts: contactsFor(ws, version),
    date: version.letterDate || longDate(Date.now()), to: version.letterTo, body: version.letterBody,
    closing: version.letterClosing || 'Sincerely,'
  };
}

/** Lines and entries that changed since this version was last looked at. */
export function stitches(ws: Workspace, version: Version): Map<string, { now: string; was: string; at: number }> {
  const out = new Map<string, { now: string; was: string; at: number }>();
  const add = (item: Line | Entry, now: string) => {
    const seen = Math.max(version.seenAt, version.createdAt, getCut(ws, version.id, item.id)?.seenAt ?? 0);
    if (item.changedAt > seen && item.prev && item.prev !== now) out.set(item.id, { now, was: item.prev, at: item.changedAt });
  };
  for (const e of getEntries(ws)) {
    if (isOut(ws, version, e)) continue;
    add(e, entryText(e));
    for (const l of getLines(ws, e.id)) if (!isOut(ws, version, l)) add(l, l.text);
  }
  return out;
}

export const entryText = (e: Pick<Entry, 'title' | 'org' | 'place' | 'start' | 'end'>) =>
  [e.title, e.org, e.place, [e.start, e.end].filter(Boolean).join(' to ')].filter(Boolean).join(', ');
