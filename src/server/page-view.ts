import { config } from '~/inseam.config';
import type { ResumeDoc } from '~/engine/types';
import { showUrl } from '~/model/clean';
import { buildDoc, fromList, getPage, getPhotos, getProfile, getVersions, type RecordList } from '~/model/workspace';

export type PublicPhoto = { url: string; small: string; alt: string; caption: string; w: number; h: number };
export type PublicPage = {
  name: string; headline: string; intro: string; style: string; searchable: boolean;
  city?: string; phone?: string; email?: string; street?: string;
  links: { label: string; url: string }[];
  portrait?: PublicPhoto; photos: PublicPhoto[];
  sections: ResumeDoc['sections'];
  card?: string;
};

/**
 * Builds a personal page from only the parts its owner turned on. Fields that
 * are off are never put in this object, so they can't reach the page source.
 */
export function publicPage(list: RecordList, photoUrl: (id: string, size: 'small' | 'large') => string): PublicPage {
  const ws = fromList(list);
  const page = getPage(ws);
  const p = getProfile(ws);
  const on = new Set(page.shows);
  const version = ws.version[page.versionId]?.deleted === false ? ws.version[page.versionId]! : getVersions(ws)[0];
  const doc = version ? buildDoc(ws, version) : null;
  const pick = (id: string): PublicPhoto => {
    const x = ws.photo[id]!;
    return { url: photoUrl(id, 'large'), small: photoUrl(id, 'small'), alt: x.alt, caption: x.caption, w: x.w, h: x.h };
  };
  const photos = on.has('photos') ? getPhotos(ws) : [];
  const portrait = photos.find((x) => x.role === 'portrait');
  return {
    name: p.name,
    headline: on.has('headline') ? (version?.headline || p.headline) : '',
    intro: page.intro, style: page.style, searchable: page.searchable,
    ...(on.has('city') && p.city ? { city: p.city } : {}),
    ...(on.has('phone') && p.phone ? { phone: p.phone } : {}),
    ...(on.has('email') && p.email ? { email: p.email } : {}),
    ...(on.has('street') && p.street ? { street: p.street } : {}),
    links: on.has('links') ? p.links.filter((l) => l.url).map((l) => ({ label: l.label || showUrl(l.url), url: l.url })) : [],
    ...(portrait ? { portrait: pick(portrait.id) } : {}),
    photos: photos.filter((x) => x.role === 'work').slice(0, config.limits.workPhotos).map((x) => pick(x.id)),
    // Record ids stay home: they mean nothing to a reader.
    sections: (doc?.sections ?? []).filter((s) => !on.has(`hide-${s.kind}`)).map((s, i) => ({
      ...s, entries: s.entries.map((e, j) => ({ ...e, id: `${i}-${j}`, lines: e.lines.map((l, k) => ({ id: `${i}-${j}-${k}`, text: l.text })) }))
    }))
  };
}

