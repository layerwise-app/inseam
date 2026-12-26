import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { edit, flush, showMine, useStore } from '~/client/store';
import { fileName, resumePdf } from '~/client/export';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '~/components/ui/dialog';
import { ConfirmEmail } from '~/components/ConfirmEmail';
import { download, Note, PanelTitle } from '~/components/kit';
import { layoutResume } from '~/engine/layout';
import { longDate } from '~/engine/dates';
import { config } from '~/inseam.config';
import { useSession } from '~/lib/auth-client';
import { getLinks, makeLink, switchLink } from '~/lib/inseam.functions';
import { newId, type SentCopy, type Version } from '~/model/records';
import { buildLetter, getSent, type Workspace } from '~/model/workspace';
import { getStyle } from '~/resume-styles';
import { Sheet } from './Sheet';
import type { Cutting } from './use-maker';

type LinkRow = { token: string; sentId: string; on: boolean; opens: number };

/** How many lines read differently now than in the copy that was sent. */
export function changedSince(ws: Workspace, copy: SentCopy): number {
  let n = 0;
  for (const s of copy.doc?.sections ?? []) for (const e of s.entries) {
    const now = ws.entry[e.id];
    if (!now || now.deleted || (['title', 'org', 'place', 'start', 'end'] as const).some((f) => now[f] !== e[f])) n++;
    for (const l of e.lines) { const line = ws.line[l.id]; if (!line || line.deleted || line.text !== l.text) n++; }
  }
  return n;
}

export function SentPanel({ version, cutting }: { version: Version; cutting: Cutting }) {
  const { ws, cut, choice, style } = cutting;
  const { space, mine } = useStore();
  const session = useSession();
  const [to, setTo] = useState('');
  const [links, setLinks] = useState<LinkRow[] | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState<SentCopy | null>(null);
  const signedIn = space.startsWith('u:');
  const copies = getSent(ws);
  useEffect(() => {
    if (!signedIn) return;
    const load = () => getLinks().then(setLinks).catch(() => setLinks((l) => l ?? []));
    void load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, [signedIn]);

  const keep = () => {
    if (!cut) return;
    void edit({ kind: 'sent', id: newId(), set: { versionId: version.id, to: to.trim() || version.name, sentAt: Date.now(), style: style.id, paper: choice.paper, doc: cut.doc, letter: version.letterBody.trim() ? buildLetter(ws, version) : null } });
    setTo('');
    toast('Kept. This copy stays as it is now, whatever you change later.');
  };
  const act = async (id: string, run: () => Promise<void>) => {
    setBusy(id); setProblem('');
    try { await run(); } catch (e) { setProblem((e as Error).message || 'That didn’t work. Try again.'); }
    setBusy('');
  };
  const create = (c: SentCopy) => act(c.id, async () => {
    await flush();
    const row = await makeLink({ data: { sentId: c.id } });
    setLinks((l) => [row, ...(l ?? []).filter((x) => x.sentId !== c.id)]);
    await copyLink(row.token);
  });
  const flip = (row: LinkRow) => act(row.sentId, async () => {
    const { on } = await switchLink({ data: { token: row.token, on: !row.on } });
    setLinks((l) => (l ?? []).map((x) => (x.token === row.token ? { ...x, on } : x)));
  });

  return (
    <div className="slip on-paper p-4">
      <PanelTitle>Sent copies</PanelTitle>
      <Note className="mb-2">Keep a copy of what you send. Later changes never touch it.</Note>
      <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); keep(); }}>
        <label className="flex-1"><span className="block text-[13px] text-thread-soft">Who is it for?</span>
          <input className="field" value={to} maxLength={200} onChange={(e) => setTo(e.target.value)} placeholder={ws.jobAd[version.jobAdId]?.org || 'Employer'} /></label>
        <button type="submit" className="btn btn-main">Keep a copy</button>
      </form>
      {problem ? <Note tone="warn" className="mt-2">{problem}</Note> : null}
      {copies.length ? (
        <ul className="mt-4">
          {copies.map((c) => {
            const row = links?.find((l) => l.sentId === c.id);
            const n = changedSince(ws, c);
            return (
              <li key={c.id} className="border-t border-rule py-3">
                <p className="text-[15px] font-semibold leading-5">{c.to}</p>
                <Note>{longDate(c.sentAt)}, {getStyle(c.style).name}. {n ? `${n} ${n === 1 ? 'thing' : 'things'} changed in your lines since then, but not here.` : 'Same as your lines today.'}</Note>
                <div className="-ml-1.5 mt-0.5 flex flex-wrap">
                  <button type="button" className="small-btn" onClick={() => setOpen(c)}>Look at it</button>
                  <button type="button" className="small-btn" onClick={() => void resumePdf(c.doc!, getStyle(c.style), c.paper).then((b) => download(`${fileName(c.doc!.name, c.to)}.pdf`, b as BlobPart, 'application/pdf')).catch((e: Error) => setProblem(e.message))}>Download PDF</button>
                  {config.parts.privateLinks && signedIn && links && !row ? <button type="button" className="small-btn" disabled={busy === c.id} onClick={() => void create(c)}>{busy === c.id ? 'Making the link…' : 'Make a private link'}</button> : null}
                </div>
                {row ? (
                  <div className="mt-1 text-[14px] leading-5">
                    <p>{row.on ? 'The link is on.' : 'The link is off, and nobody can open it.'} Opened {row.opens} {row.opens === 1 ? 'time' : 'times'}.</p>
                    <div className="-ml-1.5 flex flex-wrap">
                      {row.on ? <button type="button" className="small-btn" onClick={() => void copyLink(row.token)}>Copy link</button> : null}
                      {row.on ? <a className="small-btn inline-flex items-center" href={`/r/${row.token}`} target="_blank" rel="noopener noreferrer">Open it</a> : null}
                      <button type="button" className="small-btn" disabled={busy === c.id} onClick={() => void flip(row)}>{row.on ? 'Turn off' : 'Turn on'}</button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : <Note className="mt-4 border-t border-rule pt-3">Nothing kept yet. When you apply, keep a copy here, so you know in the interview what they read.</Note>}
      {config.parts.privateLinks && session.data && mine !== 'anon' && !signedIn ? <Note className="mt-3 border-t border-rule pt-3">These copies belong to a sample person. You can send your own as private links. <button type="button" className="link" onClick={() => void showMine()}>Go to your own table</button></Note> : null}
      <ConfirmEmail className="mt-4 border-t border-rule pt-4" />
      {config.parts.privateLinks && !session.data ? <Note className="mt-3 border-t border-rule pt-3"><Link to="/sign-up" search={{ back: 'sent' }} className="link">Make an account</Link> or <Link to="/sign-in" search={{ back: 'sent' }} className="link">sign in</Link> to send a copy as a private link. You can turn a link off, and you only see how many times it was opened.</Note> : null}
      <Dialog open={!!open} onOpenChange={(x) => !x && setOpen(null)}>
        <DialogContent className="max-h-[92vh] overflow-auto bg-mat p-4 pt-14 sm:max-w-3xl [&>button]:bg-paper">
          <DialogTitle className="absolute left-4 top-5 text-mat-text">Sent to {open?.to}</DialogTitle>
          <DialogDescription className="sr-only">The copy exactly as it was sent.</DialogDescription>
          {open?.doc ? layoutResume(open.doc, getStyle(open.style), open.paper).pages.map((_, i) => <Sheet key={i} layout={layoutResume(open.doc!, getStyle(open.style), open.paper)} index={i} label={`Page ${i + 1}`} />) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

async function copyLink(token: string) {
  const url = `${location.origin}/r/${token}`;
  try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { toast(url, { duration: 15000 }); }
}
