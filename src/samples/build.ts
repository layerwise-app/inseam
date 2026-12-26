import { matchAd, moveUp, orderForAd } from '~/model/match';
import { blank, cutId, type Kind, type Records } from '~/model/records';
import { emptyWorkspace, getLines, keepOrder, type Workspace } from '~/model/workspace';
import type { SamplePerson } from './types';

/** Turns a sample file into the same records a real person has. */
export function buildSample(p: SamplePerson): Workspace {
  const ws = emptyWorkspace();
  const put = <K extends Kind>(kind: K, id: string, set: Partial<Records[K]>) => {
    (ws[kind] as Record<string, Records[K]>)[id] = { ...blank(kind, id), ...set };
  };
  put('profile', 'me', p.profile);
  p.entries.forEach((e, i) => {
    const { lines, ...rest } = e;
    put('entry', `e${i}`, { ...rest, order: i });
    lines.forEach((text, j) => put('line', `e${i}-${j}`, { entryId: `e${i}`, text, order: j }));
  });
  p.versions.forEach((v, i) => {
    const id = `v${i}`;
    put('jobAd', `job${i}`, v.job);
    put('version', id, {
      name: v.name, headline: !v.headline || v.headline === p.profile.headline ? '' : v.headline, jobAdId: `job${i}`, order: i, tape: v.pages, sections: v.sections ?? [],
      ...(v.letter ? { letterDate: v.letter.date, letterTo: v.letter.to, letterBody: v.letter.body, letterClosing: v.letter.closing } : {})
    });
    put('style', id, { style: v.style, paper: v.paper ?? 'letter' });
  });
  const summary = new Map(p.versions.map((v, i) => [`v${i}`, v.summary]));
  const leaveOut = new Map(p.versions.map((v, i) => [`v${i}`, new Set(v.leaveOut)]));
  // Each version is cut for its job by the same rules the maker uses.
  for (const version of Object.values(ws.version)) {
    const lines = Object.values(ws.line);
    const match = matchAd(ws.jobAd[version.jobAdId]?.text ?? '', lines);
    const ranks = new Map(orderForAd(keepOrder(ws, version), match).map((l, i) => [l.id, i]));
    for (const entry of Object.values(ws.entry)) {
      const own = getLines(ws, entry.id);
      if (leaveOut.get(version.id)!.has(entry.title)) put('cut', cutId(version.id, entry.id), { versionId: version.id, itemId: entry.id, out: true });
      const order = entry.kind === 'summary' ? own : moveUp(own, match);
      order.forEach((l, pos) => put('cut', cutId(version.id, l.id), {
        versionId: version.id, itemId: l.id, pos,
        rank: entry.kind === 'summary' ? -10 : ranks.get(l.id)!,
        ...(entry.kind === 'summary' ? { out: pos !== (summary.get(version.id) ?? 0) } : {})
      }));
    }
  }
  put('page', 'me', { name: p.id, on: true, versionId: `v${p.page.version}`, style: p.page.style, intro: p.page.intro, shows: p.page.shows, searchable: false });
  p.photos.forEach((x, i) => put('photo', `p${i}`, { role: x.role, alt: x.alt, caption: x.caption, w: x.w, h: x.h, order: i, src: `/samples/${x.file}` }));
  return ws;
}
