import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { edit, flush, getFile, getState, pull, putFile, showMine, useStore } from '~/client/store';
import { drawCard, preparePhoto } from '~/client/photo';
import { config, sectionKinds } from '~/inseam.config';
import { checkName, removePhoto, setPageAddress, suggestName, uploadPhoto } from '~/lib/inseam.functions';
import { useSession } from '~/lib/auth-client';
import { cn } from '~/lib/utils';
import { nameProblem } from '~/model/names';
import { newId, type Photo } from '~/model/records';
import { getEntries, getPage, getPhotos, getProfile, getVersions, toList } from '~/model/workspace';
import { publicPage } from '~/server/page-view';
import { getStyle, resumeStyles } from '~/resume-styles';
import { Alts } from './maker/Lines';
import { cssFace } from './maker/Sheet';
import { ConfirmEmail } from './ConfirmEmail';
import { AreaField, Check, Note, PanelTitle, TextField } from './kit';
import { PersonalPage } from './PersonalPage';

/** Turns photo records into addresses the browser can show. */
export function usePhotoUrls(): (id: string, size: 'small' | 'large') => string {
  const { ws, space } = useStore();
  const [local, setLocal] = useState<Record<string, string>>({});
  const made = useRef<string[]>([]);
  const waiting = getPhotos(ws).filter((p) => p.src === 'local').map((p) => p.id).join();
  useEffect(() => {
    let off = false;
    void Promise.all(waiting.split(',').filter(Boolean).flatMap((id) => (['large', 'small'] as const).map(async (size) => {
      const blob = await getFile(space, id, size);
      if (!blob || off) return null;
      const url = URL.createObjectURL(blob);
      made.current.push(url);
      return [`${id}|${size}`, url] as const;
    }))).then((all) => { if (!off) setLocal(Object.fromEntries(all.filter((x) => !!x))); });
    return () => { off = true; };
  }, [waiting, space]);
  useEffect(() => () => made.current.forEach((u) => URL.revokeObjectURL(u)), []);
  return (id, size) => {
    const p = ws.photo[id];
    if (!p) return '';
    if (p.src === 'local') return local[`${id}|${size}`] ?? '';
    if (p.src === 'stored') return `/api/photo/me/${id}?size=${size}`;
    return size === 'small' ? p.src.replace(/\.webp$/, '-small.webp') : p.src;
  };
}

const showLabels: [string, string, string?][] = [
  ['headline', 'Headline'], ['city', 'City and state'], ['links', 'Links'], ['photos', 'Photos'],
  ['email', 'Email', 'Off by default. When on, anybody can read it, including spam robots.'],
  ['phone', 'Phone', 'Off by default.'], ['street', 'Street address', 'Off by default. Few people need this on.']
];

export function PageEditor() {
  const { ws, space } = useStore();
  const page = getPage(ws);
  const url = usePhotoUrls();
  const [wide, setWide] = useState(true);
  const view = useMemo(() => publicPage(toList(ws), url), [ws, url]);
  const versions = getVersions(ws);
  const has = new Set(getEntries(ws).map((e) => e.kind));
  const set = (patch: Record<string, unknown>) => void edit({ kind: 'page', id: 'me', set: patch });
  const toggle = (id: string, on: boolean) => set({ shows: on ? [...page.shows.filter((x) => x !== id), id] : page.shows.filter((x) => x !== id) });
  const style = page.style || ws.style[versions[0]?.id ?? '']?.style || 'selvage';

  return (
    <div className="mx-auto grid max-w-[1520px] gap-7 px-4 pb-16 pt-5 sm:px-6 lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
      <div className="slip on-paper self-start lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-auto">
        <div className="border-b border-rule p-4">
          <h1 className="text-[19px] font-semibold leading-6">Your personal page</h1>
          <Note>A small website from the same words. It’s off until you turn it on.</Note>
        </div>
        <Address key={space} />
        <ConfirmEmail className="border-b border-rule p-4" />
        <section className="border-b border-rule p-4">
          <PanelTitle className="mb-2">Look</PanelTitle>
          <div role="radiogroup" aria-label="Style of the page" className="grid grid-cols-2 gap-x-4">
            {resumeStyles.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 py-1 text-[15px]"><input type="radio" name="page-style" className="tick" checked={style === s.id} onChange={() => set({ style: s.id })} />{s.name}</label>
            ))}
          </div>
          <Note className="mt-1">Each layout goes with 2 resume styles.</Note>
        </section>
        <section className="border-b border-rule p-4">
          <PanelTitle>Words</PanelTitle>
          <AreaField label="Introduction" value={page.intro} maxLength={1200} onSave={(intro, base) => void edit({ kind: 'page', id: 'me', set: { intro }, base: { intro: base } })} placeholder="Say hello in 2 or 3 sentences" className="mt-2" />
          <Alts kind="page" record={page} />
          {versions.length > 1 ? (
            <label className="mt-3 block"><span className="block text-[13px] text-thread-soft">Headline and lines come from</span>
              <select className="field" value={page.versionId || versions[0]!.id} onChange={(e) => set({ versionId: e.target.value })}>{versions.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
          ) : null}
          <Note className="mt-2">A page has room, so lines in the tray are shown too. To keep a line off, uncheck it on the Resume tab.</Note>
        </section>
        <section className="border-b border-rule p-4">
          <PanelTitle className="mb-1">What it shows</PanelTitle>
          {showLabels.map(([id, label, hint]) => <Check key={id} label={label} hint={hint} checked={page.shows.includes(id)} onChange={(on) => toggle(id, on)} />)}
          {sectionKinds.filter((k) => k !== 'summary' && has.has(k)).map((k) => <Check key={k} label={config.sections[k]} checked={!page.shows.includes(`hide-${k}`)} onChange={(on) => toggle(`hide-${k}`, !on)} />)}
          <Check label="Let search engines find it" checked={page.searchable} onChange={(searchable) => set({ searchable })} className="mt-2 border-t border-rule pt-3" />
        </section>
        <Photos url={url} />
      </div>
      <div className="min-w-0">
        <div className="mb-3 flex items-center justify-between gap-4 text-[15px]">
          <p>{space.startsWith('s:') ? <>A sample. <Link to="/$name" params={{ name: page.name }} className="link-mat">See the finished page</Link></> : 'This is how it will look.'}</p>
          <div className="hidden sm:flex" role="group" aria-label="Preview width">
            {([[true, 'Desktop'], [false, 'Phone']] as const).map(([w, label]) => <button key={label} type="button" aria-pressed={wide === w} onClick={() => setWide(w)} className={cn('-ml-px border px-3 py-1 text-[14px]', wide === w ? 'relative border-paper bg-paper font-semibold text-thread' : 'border-mat-soft bg-mat')}>{label}</button>)}
          </div>
        </div>
        <div className={cn('mx-auto overflow-hidden bg-paper', wide ? 'w-full' : 'max-w-[390px]')}>
          {view.name || view.intro ? <PersonalPage page={{ ...view, style }} eager={false} /> : <div className="on-paper p-10 text-thread"><p className="text-[17px]">Nothing to show yet. Add your name and a few lines on the <Link to="/" className="link">Resume</Link> tab, and they appear here.</p></div>}
        </div>
      </div>
    </div>
  );
}

function Address() {
  const { ws, space, mine } = useStore();
  const session = useSession();
  const page = getPage(ws);
  const called = getProfile(ws).name || session.data?.user.name || '';
  const [idea, setIdea] = useState('');
  const touched = useRef(false);
  const [name, setName] = useState(page.name);
  const [problem, setProblem] = useState<string | null>(null);
  const [free, setFree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState('');
  const signedIn = space.startsWith('u:');
  useEffect(() => { setOrigin(location.host); }, []);
  useEffect(() => { setName(page.name); }, [page.name]);
  // A page without an address starts with a free one from the person's name.
  useEffect(() => {
    if (!signedIn || page.name || touched.current || !called.trim()) return;
    let off = false;
    suggestName({ data: { called } }).then((r) => { if (!off && !touched.current && r.name) { setIdea(r.name); setName(r.name); } }).catch(() => {});
    return () => { off = true; };
  }, [signedIn, page.name, called]);
  useEffect(() => {
    setFree(false);
    const key = name.trim().toLowerCase();
    if (!key || key === page.name) { setProblem(null); return; }
    const bad = nameProblem(key);
    if (bad) { setProblem(key.length < config.limits.nameMin ? null : bad); return; }
    setProblem(null);
    if (!signedIn) return;
    if (key === idea) { setFree(true); return; }
    const t = setTimeout(() => { checkName({ data: { name: key } }).then((r) => { setProblem(r.problem); setFree(!r.problem); }).catch(() => {}); }, 400);
    return () => clearTimeout(t);
  }, [name, signedIn, page.name, idea]);

  if (session.data && !signedIn) {
    return (
      <section className="border-b border-rule p-4">
        <PanelTitle>Address</PanelTitle>
        {mine === 'anon' ? <p role="status" className="text-[15px]">Bringing your table into your account…</p> : (
          <><Note className="mb-3">This page belongs to a sample person. Yours gets its own address.</Note><button type="button" className="btn btn-main" onClick={() => void showMine()}>Go to your own page</button></>
        )}
      </section>
    );
  }
  if (!signedIn) {
    return (
      <section className="border-b border-rule p-4">
        <PanelTitle>Address</PanelTitle>
        <Note className="mb-3">{space.startsWith('s:') ? 'This page belongs to a sample person. Yours gets its own address.' : 'Everything on this table is ready. An account gives the page its address and saves your work.'}</Note>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Link to="/sign-up" search={{ back: 'page' }} className="btn btn-main">Make an account to publish</Link><Link to="/sign-in" search={{ back: 'page' }} className="link text-[15px]">Sign in</Link></div>
      </section>
    );
  }
  const save = async (on: boolean) => {
    setBusy(true);
    setProblem(null);
    try {
      await edit({ kind: 'page', id: 'me', set: { style: page.style || 'selvage' } });
      // A page needs a name at the top.
      if (on && !getProfile(ws).name && called) await edit({ kind: 'profile', id: 'me', set: { name: called }, base: { name: '' } });
      await flush();
      const r = await setPageAddress({ data: { name, on } });
      if ('problem' in r) setProblem(r.problem);
      else {
        await pull();
        toast(r.on ? 'Your page is on.' : 'Your page is off. Nobody can open it.');
        if (r.on) await makeCard(getState().ws).catch(() => toast('The page is on. Its preview picture wasn’t made, so shared links show words only.'));
      }
    } catch (e) { setProblem((e as Error).message || 'That didn’t work. Try again.'); }
    setBusy(false);
  };
  return (
    <section className="border-b border-rule p-4">
      <PanelTitle>Address</PanelTitle>
      <form onSubmit={(e) => { e.preventDefault(); void save(true); }}>
        <label className="mt-1 block text-[13px] text-thread-soft" htmlFor="page-name">{config.limits.nameMin} to {config.limits.nameMax} letters, numbers, or hyphens</label>
        <div className="flex items-baseline"><span className="max-w-[45%] shrink-0 truncate text-[15px] text-thread-soft">{origin}/</span>
          <input id="page-name" className="field" value={name} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={!!problem} aria-describedby="page-name-note" onChange={(e) => { touched.current = true; setName(e.target.value.toLowerCase().replace(/\s+/g, '-')); }} /></div>
        <p id="page-name-note" role="status" className={cn('mt-1 min-h-5 text-[13px]', problem ? 'text-warn' : 'text-thread-soft')}>{problem ?? (free ? (name === idea ? 'Made from your name, and it’s free. Change it if you like.' : 'This name is free.') : page.on ? 'Your page is on.' : 'Your page is off.')}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {!page.on || name !== page.name ? <button type="submit" className="btn btn-main" disabled={busy || !name || !!problem}>{busy ? 'Working…' : page.on ? 'Change the address' : 'Turn the page on'}</button> : null}
          {page.on ? <button type="button" className="btn btn-line" disabled={busy} onClick={() => { setName(page.name); void save(false); }}>Turn it off</button> : null}
          {page.on ? <a href={`/${page.name}`} target="_blank" rel="noopener" className="link text-[15px]">Open the page</a> : null}
        </div>
      </form>
    </section>
  );
}

async function makeCard(ws: ReturnType<typeof useStore>['ws']) {
  const page = getPage(ws);
  const p = getProfile(ws);
  const style = getStyle(page.style);
  const portrait = page.shows.includes('photos') ? getPhotos(ws).find((x) => x.role === 'portrait') : undefined;
  const face = (f: Parameters<typeof cssFace>[0]) => { const c = cssFace(f); return `${c.fontStyle} ${c.fontWeight} $px ${c.fontFamily}`; };
  const blob = await drawCard({ name: p.name || page.name, headline: publicPage(toList(ws), () => '').headline, nameFont: face(style.name_.face), textFont: face(style.body.face), caps: !!style.name_.caps, ...(portrait ? { portrait: `/api/photo/me/${portrait.id}?size=large` } : {}) });
  const form = new FormData();
  form.set('large', new File([blob], 'card')); form.set('small', new File([blob], 'card')); form.set('id', 'card'); form.set('card', '1');
  const { problem } = await uploadPhoto({ data: form });
  if (problem) throw new Error(problem);
}

function Photos({ url }: { url: (id: string, size: 'small' | 'large') => string }) {
  const { ws, space } = useStore();
  const photos = getPhotos(ws);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const portrait = photos.find((p) => p.role === 'portrait');
  const work = photos.filter((p) => p.role === 'work');
  const add = async (file: File | undefined, role: Photo['role']) => {
    if (!file) return;
    setBusy(true); setProblem('');
    try {
      const { large, small, w, h } = await preparePhoto(file);
      const id = role === 'portrait' && portrait && portrait.src !== 'stored' ? portrait.id : newId();
      await putFile(id, large, small);
      if (role === 'portrait' && portrait && portrait.id !== id) await drop(portrait);
      await edit({ kind: 'photo', id, set: { role, src: 'local', w, h, order: role === 'portrait' ? -1 : (work.at(-1)?.order ?? 0) + 1, alt: '', caption: '' } });
      if (space.startsWith('u:')) await flush();
    } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  };
  const drop = async (p: Photo) => {
    if (p.src === 'stored') await removePhoto({ data: { id: p.id } }).catch(() => {});
    await edit({ kind: 'photo', id: p.id, set: { deleted: true } });
  };
  const picker = (label: string, role: Photo['role']) => (
    <label className={cn('btn btn-line mt-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-chalk', busy && 'opacity-60')}>{busy ? 'Resizing…' : label}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { void add(e.target.files?.[0], role); e.target.value = ''; }} /></label>
  );
  const row = (p: Photo) => (
    <div key={p.id} className="mt-3 grid grid-cols-[72px_minmax(0,1fr)] gap-3">
      {url(p.id, 'small') ? <img src={url(p.id, 'small')} alt="" className="aspect-square w-full object-cover" /> : <span className="aspect-square bg-paper-soft" />}
      <div>
        <TextField label="Describe it for people who can’t see it" value={p.alt} onSave={(alt, base) => void edit({ kind: 'photo', id: p.id, set: { alt }, base: { alt: base } })} />
        {p.role === 'work' ? <TextField label="Caption" value={p.caption} onSave={(caption, base) => void edit({ kind: 'photo', id: p.id, set: { caption }, base: { caption: base } })} /> : null}
        <button type="button" className="small-btn -ml-1.5" onClick={() => void drop(p)}>Remove</button>
      </div>
    </div>
  );
  return (
    <section className="p-4">
      <PanelTitle>Photos</PanelTitle>
      <Note>JPEG, PNG, or WebP up to {config.limits.photoMb} MB. They’re resized here, and location data is removed.</Note>
      {portrait ? row(portrait) : null}
      {picker(portrait ? 'Change the portrait' : 'Add a portrait', 'portrait')}
      <div className="mt-4 border-t border-rule pt-3"><h3 className="text-[14px] font-semibold">Pictures of your work</h3>{work.map(row)}{work.length < config.limits.workPhotos ? picker('Add a picture', 'work') : null}</div>
      {problem ? <Note tone="warn" className="mt-2">{problem}</Note> : null}
    </section>
  );
}
