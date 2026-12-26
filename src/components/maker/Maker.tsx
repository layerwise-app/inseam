import { useEffect, useMemo, useState } from 'react';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { edit, showMine, useStore } from '~/client/store';
import { Footer, Header } from '~/components/Shell';
import { config } from '~/inseam.config';
import { cn } from '~/lib/utils';
import { stem } from '~/model/match';
import { newId, type Version } from '~/model/records';
import { ExportMenu } from './ExportMenu';
import { JobPanel } from './JobAd';
import { focusItem, LinesPanel } from './Lines';
import { SentPanel } from './Sent';
import { Stage } from './Stage';
import { StylePanel } from './StylePanel';
import { reads } from './Tape';
import { TrayPanel } from './Tray';
import { newVersion, onePage, toPages, useCutting, useVersion } from './use-maker';

const sides = [
  { id: 'tray', label: 'Tray' },
  { id: 'job', label: 'Job ad' },
  { id: 'style', label: 'Style' },
  { id: 'sent', label: 'Sent' }
] as const;
type Side = (typeof sides)[number]['id'];
type View = 'page' | 'lines' | Side;

const home = getRouteApi('/');

const wordStem = new Map<string, string>();
const stemOf = (word: string) => {
  let s = wordStem.get(word);
  if (s === undefined) { s = stem(word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, '')); wordStem.set(word, s); }
  return s;
};

export function Maker() {
  const { ws, space, versions, version, choose } = useVersion();
  const { tab } = home.useSearch();
  const navigate = useNavigate();
  const { status, ready } = useStore();
  const [live, setLive] = useState<number | null>(null);
  const [side, setSide] = useState<Side>(sides.find((s) => s.id === tab)?.id ?? 'tray');
  const [view, setView] = useState<View>(tab ?? 'page');
  const [selected, setSelected] = useState<string | null>(null);
  const cutting = useCutting(version, live);
  const { cut, paper, stops, target, match, changed } = cutting;
  const sample = space.startsWith('s:');
  const lineIds = useMemo(() => new Set(Object.keys(ws.line)), [ws.line]);

  useEffect(() => { setLive(null); setSelected(null); }, [version?.id, space]);
  useEffect(() => { if (live !== null && version) setLive(null); }, [version?.tape]);

  // The tab in the address is only for arriving.
  useEffect(() => { if (tab) void navigate({ to: '/', search: {}, replace: true, resetScroll: false }); }, [tab]);

  const settle = (pt: number) => {
    if (!version) return;
    const tape = toPages(pt, paper);
    if (tape === version.tape) { setLive(null); return; }
    setLive(pt);
    void edit({ kind: 'version', id: version.id, set: { tape } });
  };
  const pick = (id: string) => { setSelected(id); setView('lines'); focusItem(id); };
  const stitched = useMemo(() => new Map([...changed].map(([id, c]) => [id, `Changed. It was: ${c.was}`])), [changed]);
  const chalk = useMemo(() => {
    if (!match || (side !== 'job' && view !== 'job')) return undefined;
    return (id: string, word: { t: string }) => lineIds.has(id) && match.shared.has(stemOf(word.t));
  }, [match, side, view, lineIds]);

  if (!version || !cut || !stops) {
    return (
      <Frame>
        <Header />
        <Empty loading={!ready || status === 'loading'} />
        <Footer />
      </Frame>
    );
  }
  const pages = cut.layout.pages.length;
  const summary = `${cut.kept.length} ${cut.kept.length === 1 ? 'line' : 'lines'} on the page, ${cut.fell.length} in the tray.`;
  const h = onePage(paper);
  const panel = (id: Side) => id === 'tray' ? <TrayPanel version={version} cutting={cutting} onEdit={pick} />
    : id === 'job' ? <JobPanel key={version.id} version={version} cutting={cutting} />
      : id === 'style' ? <StylePanel version={version} cutting={cutting} /> : <SentPanel version={version} cutting={cutting} />;
  const shownSides = sides.filter((s) => s.id !== 'job' || config.parts.jobAd);

  return (
    <Frame>
      <Header back={view === 'page' ? 'resume' : view} actions={<ExportMenu version={version} cutting={cutting} what="resume" />} />
      <main className="on-mat mat flex-1">
        <div className="mx-auto max-w-[1520px] px-4 pb-16 pt-5 sm:px-6">
          {sample ? <Welcome /> : <h1 className="sr-only">Your resume</h1>}
          <Versions versions={versions} version={version} choose={choose} />

          <div role="tablist" aria-label="Parts of the table" className="sticky top-0 z-20 -mx-4 mb-4 flex overflow-x-auto border-b border-mat-line bg-mat-deep px-2 xl:hidden">
            {[{ id: 'page', label: 'Page' }, { id: 'lines', label: 'Lines' }, ...shownSides].map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={view === t.id} data-tray-target={t.id === 'tray' && view !== 'tray' ? '' : undefined} onClick={() => { setView(t.id as View); if (t.id !== 'page' && t.id !== 'lines') setSide(t.id as Side); }}
                className={cn('shrink-0 border-b-2 px-2.5 py-3 text-[14px] leading-5', view === t.id ? 'border-paper font-semibold' : 'border-transparent')}>
                {t.label}{t.id === 'tray' && cut.fell.length ? <span className="tabular"> {cut.fell.length}</span> : null}
              </button>
            ))}
          </div>

          <div className="xl:grid xl:grid-cols-[minmax(300px,360px)_minmax(0,1fr)_minmax(300px,340px)] xl:gap-7">
            <div className={cn(view !== 'lines' && 'hidden xl:block', 'xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:self-start xl:overflow-auto')} data-panel="lines">
              <LinesPanel version={version} cutting={cutting} selected={selected} />
            </div>
            <div className={cn(view !== 'page' && 'hidden xl:block', 'mx-auto w-full max-w-[860px]')} data-panel="page">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pl-[9%]">
                <p className="text-[15px] leading-5" aria-live="polite"><strong className="tabular">{reads(cut.layout.end, paper)}</strong> of words{pages > 1 ? `, ${pages} pages` : ''}. {summary}</p>
                <div className="flex" role="group" aria-label="Pull the tape to">
                  {[1, 2].map((n) => (
                    <button key={n} type="button" aria-pressed={Math.abs(target - n * h) < 2} onClick={() => settle(n * h)} className={cn('border px-3 py-1 text-[14px] leading-5 -ml-px', Math.abs(target - n * h) < 2 ? 'relative border-paper bg-paper font-semibold text-thread' : 'border-mat-soft bg-mat')}>{n} {n === 1 ? 'page' : 'pages'}</button>
                  ))}
                </div>
              </div>
              <div className={cn(!ready && 'sample-only')}>
                <Stage
                  layout={cut.layout} target={target} tape={{ end: cut.layout.end, stops: stops.ends, summary, onPull: setLive, onSet: settle }} glideKey={`${space}|${version.id}`} lineIds={lineIds}
                  selected={selected} onPick={pick} chalked={chalk} stitched={stitched}
                />
              </div>
              {stitched.size ? <p className="mt-3 pl-[9%] text-[14px] text-mat-text">The stitches in the margin mark {stitched.size} {stitched.size === 1 ? 'place' : 'places'} you changed somewhere else. <button type="button" className="link-mat" onClick={() => void edit({ kind: 'version', id: version.id, set: { seenAt: Date.now() } })}>I’ve seen them</button></p> : null}
            </div>
            <div className={cn((view === 'page' || view === 'lines') && 'hidden xl:block', 'xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:self-start xl:overflow-auto')} data-panel="side">
              <div role="tablist" aria-label="Tools" className="mb-3 hidden border-b border-mat-line xl:flex">
                {shownSides.map((t) => (
                  <button key={t.id} type="button" role="tab" aria-selected={side === t.id} onClick={() => { setSide(t.id); setView(t.id); }} className={cn('-mb-px border-b-2 px-3 py-2 text-[15px] leading-5', side === t.id ? 'border-paper font-semibold' : 'border-transparent hover:border-mat-soft')}>
                    {t.label}{t.id === 'tray' && cut.fell.length ? <span className="tabular"> {cut.fell.length}</span> : null}
                  </button>
                ))}
              </div>
              {panel(side)}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </Frame>
  );
}

export const Frame = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-dvh flex-col bg-mat-deep">{children}</div>;

function Welcome() {
  const { hasOwn } = useStore();
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
      <div>
        <h1 className="max-w-[22ch] text-balance text-[30px] font-semibold leading-[1.08] tracking-[-0.015em] sm:text-[38px]">{config.tagline}</h1>
        <p className="mt-2 max-w-[62ch] text-[16px] leading-[1.5] text-mat-text">This table belongs to a sample person. Pull the yellow tape and watch what falls off. Change anything you like.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/import" className="btn btn-mat">Bring in your resume</Link>
        <button type="button" className="btn btn-mat-line" onClick={() => void showMine()}>{hasOwn ? 'Back to your table' : 'Start with a clean sheet'}</button>
      </div>
    </div>
  );
}

function Empty({ loading }: { loading: boolean }) {
  const [busy, setBusy] = useState(false);
  const start = () => {
    setBusy(true);
    const { id, patches } = newVersion('My resume', 0);
    const entryId = newId();
    void edit([...patches, { kind: 'style', id, set: { style: 'selvage', paper: 'letter' } },
      { kind: 'entry', id: entryId, set: { kind: 'work' } }, { kind: 'line', id: newId(), set: { entryId, text: '' } }]);
  };
  return (
    <main className="on-mat mat grid flex-1 place-items-center px-4 py-20">
      {loading ? <p role="status" className="text-[17px]">Laying out the table…</p> : (
        <div className="slip on-paper w-full max-w-[34rem] p-7 sm:p-10">
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.01em]">A clean sheet</h1>
          <p className="mt-3 text-[16px] leading-[1.5]">Bring in a resume you already have, and every line of it is kept. Or start by writing 1 thing you did at work last week.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/import" className="btn btn-main">Bring in your resume</Link>
            <button type="button" className="btn btn-line" disabled={busy} onClick={start}>Start writing</button>
          </div>
        </div>
      )}
    </main>
  );
}

/** Each version is a cut from the same lines, for 1 kind of job. */
export function Versions({ versions, version, choose }: { versions: Version[]; version: Version; choose: (id: string) => void }) {
  const { ws } = useStore();
  const [naming, setNaming] = useState(false);
  const add = () => {
    if (versions.length >= config.limits.versions) { toast(`You can keep ${config.limits.versions} versions.`); return; }
    const { id, patches } = newVersion('New version', versions.length ? versions.at(-1)!.order + 1 : 0, version);
    const style = ws.style[version.id];
    void edit([...patches, { kind: 'style', id, set: { style: style?.style ?? 'selvage', paper: style?.paper ?? 'letter' } }]);
    choose(id);
    setNaming(true);
  };
  const removeIt = () => {
    void edit({ kind: 'version', id: version.id, set: { deleted: true } });
    setNaming(false);
    toast(`Deleted “${version.name}.” Your lines are all still here.`, { duration: 10000, action: { label: 'Undo', onClick: () => void edit({ kind: 'version', id: version.id, set: { deleted: false } }) } });
  };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-1 gap-y-2" role="group" aria-label="Versions">
      {versions.map((v) => (
        <button key={v.id} type="button" aria-pressed={v.id === version.id} onClick={() => { choose(v.id); setNaming(false); }}
          className={cn('border px-3 py-1.5 text-[15px] leading-5', v.id === version.id ? 'border-paper bg-paper font-semibold text-thread' : 'border-mat-soft bg-mat text-mat-text hover:border-paper')}>{v.name || 'Unnamed'}</button>
      ))}
      <button type="button" className="py-1.5 pr-3 text-[15px] leading-5 underline underline-offset-4 sm:pl-3" onClick={add}>Cut a new version</button>
      <button type="button" className="px-2 py-1.5 text-[15px] leading-5 text-mat-soft underline underline-offset-4" aria-expanded={naming} onClick={() => setNaming(!naming)}>Rename</button>
      {naming ? (
        <form className="slip on-paper flex w-full max-w-xl items-end gap-3 p-3" onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name') ?? '').trim(); if (name) void edit({ kind: 'version', id: version.id, set: { name }, base: { name: version.name } }); setNaming(false); }}>
          <label className="flex-1"><span className="block text-[13px] text-thread-soft">Name of this version</span><input key={version.id} name="name" className="field" defaultValue={version.name} maxLength={120} autoFocus onFocus={(e) => e.target.select()} /></label>
          <button type="submit" className="btn btn-main">Save</button>
          {versions.length > 1 ? <button type="button" className="btn btn-line" onClick={removeIt}>Delete</button> : null}
        </form>
      ) : null}
    </div>
  );
}
