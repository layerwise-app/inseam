import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { edit, getState, showMine } from '~/client/store';
import { formatRange } from '~/engine/dates';
import { config, sectionKinds } from '~/inseam.config';
import { fromBackup } from '~/io/export';
import { assemble, classify, roleLabels, type Role, type SourceRow } from '~/io/parse';
import { readFile } from '~/io/read-file';
import { cn } from '~/lib/utils';
import { newId, type Patch } from '~/model/records';
import { getEntries, getProfile, getVersions } from '~/model/workspace';
import { Note } from './kit';
import { newVersion } from './maker/use-maker';

/** Reads a resume and shows what was understood beside the source. */
export function Importer() {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<SourceRow[] | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [from, setFrom] = useState('');
  const [at, setAt] = useState<number | null>(null);
  const navigate = useNavigate();
  const parsed = useMemo(() => (rows ? assemble(rows) : null), [rows]);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setProblem('');
    try {
      const result = await readFile(file.name, new Uint8Array(await file.arrayBuffer()));
      if ('records' in result) {
        const patches = fromBackup(result.records);
        if (!patches.length) throw new Error(`This ${config.name} file has nothing in it.`);
        await intoMine(patches);
        toast('Everything in the file is on your table.');
        void navigate({ to: '/' });
      } else { setFrom(file.name); setRows(classify(result.text)); }
    } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  };
  const understand = () => {
    if (!text.trim()) { setProblem('Paste some words first.'); return; }
    setProblem(''); setFrom(''); setRows(classify(text));
  };
  const keep = async () => {
    if (!parsed) return;
    setBusy(true);
    await showMine();
    const { ws } = getState();
    const had = getProfile(ws);
    const blankBase = { name: '', headline: '', city: '', email: '', phone: '', street: '' };
    const patches: Patch[] = [{ kind: 'profile', id: 'me', set: { ...Object.fromEntries(Object.entries(parsed.profile).filter(([, v]) => (Array.isArray(v) ? v.length : v))), ...(had.links.length ? { links: [...had.links, ...parsed.profile.links.filter((l) => !had.links.some((x) => x.url === l.url))] } : {}) }, base: blankBase }];
    const first = getEntries(ws).length;
    for (const { id, from: _f, alts: _a, deleted: _d, order, ...set } of parsed.entries) patches.push({ kind: 'entry', id, set: { ...set, order: first + order } });
    for (const { id, from: _f, alts: _a, deleted: _d, ...set } of parsed.lines) patches.push({ kind: 'line', id, set });
    if (!getVersions(ws).length) {
      const v = newVersion('My resume', 0);
      patches.push(...v.patches, { kind: 'style', id: v.id, set: { style: 'selvage', paper: 'letter' } });
    }
    await edit(patches);
    toast(`${parsed.lines.length} lines are on your table.`);
    void navigate({ to: '/' });
  };

  if (!rows || !parsed) {
    return (
      <div className="mx-auto max-w-[860px] px-4 pb-20 pt-8 sm:px-6">
        <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.015em]">Bring in your resume</h1>
        <p className="mt-2 max-w-[60ch] text-[16px] leading-[1.5]">It’s read here, in your browser, and never uploaded. Every line is kept, even the ones we can’t place.</p>
        <div className={cn('slip on-paper mt-6 p-5 sm:p-7', over && 'outline-3 outline-dashed outline-offset-4 outline-paper')} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]); }}>
          <label className="block"><span className="text-[15px] font-semibold">Paste the text</span>
            <textarea className="field mt-1 min-h-64 !border !border-input !p-3 focus:!border-chalk" value={text} onChange={(e) => { setText(e.target.value); setProblem(''); }} placeholder="All of it, in any order" /></label>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="button" className="btn btn-main" onClick={understand}>Read it</button>
            <span className="text-[15px]">or</span>
            <label className="btn btn-line focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-chalk">{busy ? 'Reading…' : 'Choose a file'}<input type="file" className="sr-only" disabled={busy} accept=".pdf,.docx,.txt,.md,.rtf,.json,application/pdf" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} /></label>
            <Note>PDF, Word (.docx), text, or an {config.name} file, up to {config.limits.importMb} MB. You can drop it here.</Note>
          </div>
          {problem ? <p role="alert" className="mt-4 border-l-2 border-warn pl-3 text-[15px] text-warn">{problem}</p> : null}
        </div>
      </div>
    );
  }

  const setRole = (n: number, role: Role) => setRows(rows.map((r) => (r.n === n ? { ...r, role } : r)));
  const lit = (list: number[]) => at !== null && list.includes(at) && 'bg-chalk-pale';
  const p = parsed.profile;
  const headRows = rows.filter((r) => ['name', 'headline', 'contact'].includes(r.role)).map((r) => r.n);
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-28 pt-8 sm:px-6">
      <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.015em]">Here’s what we understood</h1>
      <p className="mt-2 max-w-[66ch] text-[16px] leading-[1.5]">{rows.length} rows in{from ? ` ${from}` : ' your text'}, and all {rows.length} are kept. If a row is in the wrong place, change what it is on the left.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="slip on-paper self-start p-4 sm:p-5" aria-label="Your text">
          <h2 className="mb-2 text-[17px] font-semibold">Your text</h2>
          <ol>
            {rows.map((r) => (
              <li key={r.n} onPointerEnter={() => setAt(r.n)} onPointerLeave={() => setAt(null)} onFocus={() => setAt(r.n)} className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-t border-rule py-1.5', at === r.n && 'bg-chalk-pale')}>
                <span className={cn('min-w-0 text-[14px] leading-[1.45] [overflow-wrap:anywhere]', r.role === 'section' && 'font-semibold', (r.role === 'line' || r.role === 'more') && 'pl-3')}>{r.raw.trim()}</span>
                <select value={r.role} onChange={(e) => setRole(r.n, e.target.value as Role)} aria-label={`What is “${r.text.slice(0, 40)}”?`} className="h-7 max-w-36 border border-input bg-paper px-1 text-[13px]">
                  {(Object.keys(roleLabels) as Role[]).map((k) => <option key={k} value={k}>{roleLabels[k]}</option>)}
                </select>
              </li>
            ))}
          </ol>
        </section>
        <section className="slip on-paper self-start p-4 sm:p-5 lg:sticky lg:top-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-auto" aria-label="What we understood">
          <h2 className="mb-2 text-[17px] font-semibold">Your table</h2>
          <div className={cn('border-t border-rule py-2', lit(headRows))}>
            <p className="text-[19px] font-semibold leading-6">{p.name || <span className="text-thread-soft">No name found</span>}</p>
            {p.headline ? <p className="text-[15px]">{p.headline}</p> : null}
            <Note>{[p.street, p.city, p.phone, p.email, ...p.links.map((l) => l.url)].filter(Boolean).join(', ') || 'No contact details found'}</Note>
          </div>
          {sectionKinds.map((kind) => {
            const list = parsed.entries.filter((e) => e.kind === kind);
            if (!list.length) return null;
            return (
              <div key={kind} className="border-t border-rule py-2">
                <h3 className="text-[13px] font-semibold text-thread-soft">{config.sections[kind]}</h3>
                {list.map((e) => (
                  <div key={e.id} className="mb-2.5 mt-0.5">
                    {e.title || e.org || e.start || e.end ? <div className={cn(lit(e.from))}><p className="text-[15px] font-semibold leading-5">{e.title || e.org}</p><Note>{[e.title ? e.org : '', e.place, formatRange(e.start, e.end, 'long')].filter(Boolean).join(', ')}</Note></div> : null}
                    <ul>{parsed.lines.filter((l) => l.entryId === e.id).map((l) => <li key={l.id} className={cn('py-0.5 pl-3 text-[14px] leading-[1.45] [overflow-wrap:anywhere]', lit(l.from))}>{l.text}</li>)}</ul>
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-mat-line bg-mat-deep px-4 py-3">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-3">
          <button type="button" className="btn btn-mat" disabled={busy} onClick={() => void keep()}>Put {parsed.lines.length} lines on my table</button>
          <button type="button" className="btn btn-mat-line" onClick={() => setRows(null)}>Start over</button>
        </div>
      </div>
    </div>
  );
}

/** Adds records from a file without replacing anything already here. */
async function intoMine(patches: Patch[]) {
  await showMine();
  const { ws } = getState();
  const ids = new Map<string, string>();
  const taken = (p: Patch) => p.id !== 'me' && Object.hasOwn(ws[p.kind], p.id);
  if (patches.some(taken)) {
    // The file was brought in before, so its copies get ids of their own.
    for (const p of patches) if (p.id !== 'me' && p.kind !== 'cut' && p.kind !== 'style' && !ids.has(p.id)) ids.set(p.id, newId());
  }
  const swap = (v: unknown) => (typeof v === 'string' && ids.has(v) ? ids.get(v)! : v);
  await edit(patches.map((p) => {
    const set = Object.fromEntries(Object.entries(p.set).map(([k, v]) => [k, k.endsWith('Id') ? swap(v) : v]));
    const id = p.kind === 'cut' ? p.id.split(':').map((x) => swap(x)).join(':') : (swap(p.id) as string);
    return { ...p, id, set, ...(p.kind === 'profile' ? { base: { name: '', headline: '', city: '', email: '', phone: '', street: '' } } : {}) };
  }));
}
