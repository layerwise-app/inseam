import { useCallback, useEffect, useMemo, useState } from 'react';
import { edit, useStore } from '~/client/store';
import { papers } from '~/engine/types';
import { dropCount, measureStops, tapeTarget } from '~/model/fit';
import { layoutResume } from '~/engine/layout';
import { matchAd } from '~/model/match';
import { cutId, newId, type Entry, type Kind, type Line, type Patch, type Version } from '~/model/records';
import { allLines, buildDoc, entryText, getEntries, getProfile, getStyleChoice, getVersions, stitches } from '~/model/workspace';
import { getStyle } from '~/resume-styles';

const pickKey = (space: string) => `inseam:version:${space}`;

/** Which version is on the table. Remembered in this browser. */
export function useVersion() {
  const { ws, space, ready } = useStore();
  const versions = getVersions(ws);
  const [picked, setPicked] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!ready) return;
    try { const v = localStorage.getItem(pickKey(space)); if (v) setPicked((p) => ({ ...p, [space]: v })); } catch { /* fine */ }
  }, [space, ready]);
  const choose = useCallback((id: string) => {
    setPicked((p) => ({ ...p, [space]: id }));
    try { localStorage.setItem(pickKey(space), id); } catch { /* fine */ }
  }, [space]);
  const version = versions.find((v) => v.id === picked[space]) ?? versions[0];
  return { ws, space, versions, version, choose };
}

/** Everything about the version on the table, worked out from its records. */
export function useCutting(version: Version | undefined, live: number | null) {
  const { ws } = useStore();
  const choice = getStyleChoice(ws, version?.id ?? '');
  const style = getStyle(choice.style);
  const paper = choice.paper;
  const stops = useMemo(() => (version ? measureStops(ws, version, style, paper) : null), [ws.line, ws.entry, ws.cut, ws.profile, version, style, paper]);
  const target = live ?? tapeTarget(version?.tape ?? 1, paper);
  const k = stops ? dropCount(stops, target) : 0;
  const cut = useMemo(() => {
    if (!version || !stops) return null;
    const keep = stops.order.length - k;
    const off = new Set(stops.order.slice(keep).map((l) => l.id));
    const doc = buildDoc(ws, version, off);
    return { doc, off, layout: layoutResume(doc, style, paper), kept: stops.order.slice(0, keep), fell: stops.order.slice(keep) };
  }, [stops, k, style, paper, version]);
  const ad = version?.jobAdId ? ws.jobAd[version.jobAdId] : undefined;
  const match = useMemo(() => (ad?.text.trim() ? matchAd(ad.text, allLines(ws), [ad.org, getProfile(ws).city, version?.headline || getProfile(ws).headline, ...getEntries(ws).map(entryText)]) : null), [ad?.text, ad?.org, version?.headline, ws.line, ws.entry, ws.profile]);
  const changed = useMemo(() => (version ? stitches(ws, version) : new Map()), [ws.line, ws.entry, ws.cut, version]);
  return { ws, choice, style, paper, stops, target, cut, ad, match, changed, tooLong: !!stops && (stops.ends[k] ?? 0) > target + 0.05 };
}
export type Cutting = ReturnType<typeof useCutting>;

/** Saves 1 change to a line or entry, and remembers what it said before. */
export function editItem(kind: 'line' | 'entry', item: Line | Entry, set: Partial<Line & Entry>, base: Partial<Line & Entry>, versionId?: string, before?: string) {
  const now = Date.now();
  const was = before ?? (kind === 'line' ? (item as Line).text : entryText(item as Entry));
  const words = Object.keys(set).some((k) => k !== 'note' && k !== 'order');
  const patches: Patch[] = [{ kind, id: item.id, set: { ...set, ...(words ? { prev: was, changedAt: now } : {}) }, base }];
  // The version being worked on has seen its own change.
  if (versionId && words) patches.push({ kind: 'cut', id: cutId(versionId, item.id), set: { versionId, itemId: item.id, seenAt: now } });
  return edit(patches);
}

export const setCut = (versionId: string, itemId: string, set: { out?: boolean; seenAt?: number }): Patch =>
  ({ kind: 'cut', id: cutId(versionId, itemId), set: { versionId, itemId, ...set } });

/** Writes down the order lines hold their place, for every line. */
export const orderPatches = (versionId: string, order: Line[]): Patch[] =>
  order.map((l, i) => ({ kind: 'cut', id: cutId(versionId, l.id), set: { versionId, itemId: l.id, rank: i } }));

/** Patches that put records back exactly as they were. */
export function snapshot(kind: Kind, records: Record<string, object>, ids: string[]): Patch[] {
  return ids.map((id) => {
    const r = records[id] as Record<string, unknown> | undefined;
    if (!r) return { kind, id, set: { deleted: true } };
    const { id: _id, ...set } = r;
    return { kind, id, set };
  });
}

export function newVersion(name: string, order: number, from?: Version): { id: string; patches: Patch[] } {
  const id = newId();
  const { id: _i, alts: _a, deleted: _d, ...copied } = from ?? ({} as Version);
  return {
    id,
    patches: [{ kind: 'version', id, set: { ...(from ? { contacts: copied.contacts, sections: copied.sections, headline: copied.headline } : {}), name, order, tape: 1, createdAt: Date.now(), seenAt: Date.now() } }]
  };
}

export const onePage = (paper: keyof typeof papers) => papers[paper].h;
export const toPages = (pt: number, paper: keyof typeof papers) => Math.round((pt / papers[paper].h) * 10000) / 10000;
