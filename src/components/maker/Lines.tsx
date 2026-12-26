import { memo, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { edit, getState } from '~/client/store';
import { AreaField, Check, Note, TextField } from '~/components/kit';
import { formatDate, longDate, parseDate } from '~/engine/dates';
import { config, sectionKinds, type SectionKind } from '~/inseam.config';
import { cn } from '~/lib/utils';
import { helpRules, hints, type HelpRule, type Hint } from '~/model/help';
import { newId, type AnyRecord, type Entry, type Kind, type Line, type Version } from '~/model/records';
import { safeUrl } from '~/model/clean';
import { getCut, getEntries, getLines, getProfile, getVersions, isOut, type Workspace } from '~/model/workspace';
import { editItem, setCut, type Cutting } from './use-maker';

const placeholders: Record<SectionKind, string> = {
  summary: 'What you do, for whom, and what you want next', work: 'What you did, and what came of it', license: 'License, number, and when it ends',
  education: 'What you studied or finished', skills: 'Tools and skills, separated by commas', volunteer: 'What you did, and what came of it', other: 'Anything else worth keeping'
};
const addWords: Record<SectionKind, string> = { summary: 'summary', work: 'job', license: 'license', education: 'school', skills: 'skills', volunteer: 'volunteer work', other: 'something else' };

/** Everything the person ever did, in 1 place. Resumes are cut from this. */
export function LinesPanel({ version, cutting, selected }: { version: Version | undefined; cutting: Cutting; selected: string | null }) {
  const { ws, changed } = cutting;
  const profile = getProfile(ws);
  const entries = getEntries(ws);
  const notes = useMemo(() => {
    const map = new Map<string, Hint[]>();
    if (config.parts.writingHelp) for (const h of hints(getEntries(ws), (id) => getLines(ws, id), profile.helpOff)) map.set(h.itemId, [...(map.get(h.itemId) ?? []), h]);
    return map;
  }, [ws.line, ws.entry, profile.helpOff]);
  const inTray = useMemo(() => new Set(cutting.cut?.fell.map((l) => l.id)), [cutting.cut]);
  const count = entries.reduce((n, e) => n + getLines(ws, e.id).length, 0);

  return (
    <div className="slip on-paper">
      <div className="border-b border-rule px-4 py-3">
        <h2 className="text-[17px] font-semibold leading-6">Everything you’ve done</h2>
        <Note>{count} {count === 1 ? 'line' : 'lines'}. The checked ones are used in “{version?.name ?? 'this version'}.”</Note>
      </div>
      <You ws={ws} version={version} />
      {sectionKinds.map((kind) => {
        const list = entries.filter((e) => e.kind === kind);
        return (
          <section key={kind} className="border-b border-rule px-4 py-3">
            <h3 className="mb-1 text-[13px] font-semibold text-thread-soft">{config.sections[kind]}</h3>
            {list.map((e, i) => (
              <EntryBlock key={e.id} entry={e} lines={getLines(ws, e.id)} ws={ws} version={version} notes={notes} changed={changed} inTray={inTray} selected={selected} first={i === 0} last={i === list.length - 1} siblings={list} />
            ))}
            <button type="button" className="small-btn -ml-1.5" onClick={() => addEntry(kind, list)}>Add {addWords[kind]}</button>
          </section>
        );
      })}
      {config.parts.writingHelp ? <HelpSwitches off={profile.helpOff} /> : null}
    </div>
  );
}

function addEntry(kind: SectionKind, list: Entry[]) {
  const id = newId();
  const lineId = newId();
  void edit([
    { kind: 'entry', id, set: { kind, order: (list[0]?.order ?? 0) - 1 } },
    { kind: 'line', id: lineId, set: { entryId: id, order: 0, text: '' } }
  ]).then(() => focusItem(kind === 'summary' || kind === 'skills' || kind === 'other' ? lineId : id));
}
export const focusItem = (id: string) => setTimeout(() => {
  const el = document.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"] textarea, [data-item="${CSS.escape(id)}"] input:not([type=checkbox]), [data-item="${CSS.escape(id)}"] button`);
  el?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  el?.focus({ preventScroll: true });
}, 40);

/**
 * The headline that is on the paper. A version can have its own; without 1, it
 * uses the main headline, and an edit here changes that everywhere.
 */
function Headline({ ws, version }: { ws: Workspace; version: Version | undefined }) {
  const main = getProfile(ws).headline;
  // While somebody types, an empty field still belongs to this version.
  const [editing, setEditing] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const own = !!version && (version.headline !== '' || editing === version.id);
  const set = (headline: string) => { if (version) void edit({ kind: 'version', id: version.id, set: { headline } }); };
  const begin = () => {
    setEditing(version!.id);
    set(main);
    setTimeout(() => box.current?.querySelector('input')?.select(), 0);
  };
  const leave = () => {
    setEditing('');
    const now = version && getState().ws.version[version.id]?.headline;
    if (now && now === getProfile(getState().ws).headline) set('');
  };
  const drop = () => {
    const was = version!.headline;
    set('');
    setEditing('');
    toast(`“${version!.name}” uses the main headline again.`, { duration: 10000, action: { label: 'Undo', onClick: () => set(was) } });
  };
  if (!version || !own) {
    return (
      <div ref={box} className="mt-2">
        <TextField key="main" label="Headline" value={main} onSave={(headline, base) => void edit({ kind: 'profile', id: 'me', set: { headline }, base: { headline: base } })} placeholder="The work you do, in a few words" />
        {version && getVersions(ws).length > 1 ? <Note className="mt-1">The main one. Versions without their own use it. <button type="button" className="link" onClick={begin}>Use a different one in “{version.name}”</button></Note> : null}
      </div>
    );
  }
  return (
    <div ref={box} className="mt-2">
      <div onFocus={() => setEditing(version.id)} onBlur={leave}>
        <TextField key={version.id} label={`Headline in “${version.name}”`} value={version.headline} onSave={(headline, base) => void edit({ kind: 'version', id: version.id, set: { headline }, base: { headline: base } })} placeholder={main} />
      </div>
      {version.headline === main || !version.headline ? <Note className="mt-1">Only for this version. Left like this, it uses the main one.</Note>
        : <Note className="mt-1">Only in this version. {main ? <>The main one is “{main}.” <button type="button" className="link" onClick={drop}>Use the main one</button></> : 'You have no main headline yet.'}</Note>}
      <Alts kind="version" record={version} only="headline" />
    </div>
  );
}

function You({ ws, version }: { ws: Workspace; version: Version | undefined }) {
  const p = getProfile(ws);
  const [open, setOpen] = useState(false);
  /** Says so when something here is filled in but isn't on the open version. */
  const off = (field: 'city' | 'phone' | 'email' | 'street' | 'links') => {
    const filled = field === 'links' ? p.links.some((l) => l.url) : !!p[field];
    return version && filled && !version.contacts.includes(field) ? `Not on “${version.name}.” Turn it on under Style.` : undefined;
  };
  const save = (field: string) => (next: string, base: string) => void edit({ kind: 'profile', id: 'me', set: { [field]: next }, base: { [field]: base } });
  return (
    <section className="border-b border-rule px-4 py-3" data-item="you">
      <TextField label="Name" value={p.name} onSave={save('name')} autoComplete="name" inputClass="text-[17px] font-semibold" />
      <Headline ws={ws} version={version} />
      <Alts kind="profile" record={p} />
      <button type="button" className="small-btn -ml-1.5 mt-1" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide contact details' : 'Contact details'}</button>
      {open ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          <TextField label="City and state" value={p.city} onSave={save('city')} hint={off('city')} />
          <TextField label="Phone" type="tel" value={p.phone} onSave={save('phone')} hint={off('phone')} autoComplete="tel" />
          <TextField label="Email" type="email" value={p.email} onSave={save('email')} hint={off('email')} autoComplete="email" className="col-span-2" />
          <TextField label="Street address" value={p.street} onSave={save('street')} className="col-span-2" autoComplete="street-address" hint={off('street') ?? 'Off on resumes and on your page unless you turn it on.'} />
          <div className="col-span-2">
            {off('links') ? <Note>Links: {off('links')!.replace(/^N/, 'n')}</Note> : null}
            {p.links.map((l, i) => (
              <div key={i} className="mt-1 grid grid-cols-[1fr_1.4fr_auto] items-end gap-2">
                <TextField label="Link name" value={l.label} onSave={(label) => void edit({ kind: 'profile', id: 'me', set: { links: p.links.map((x, j) => (j === i ? { ...x, label } : x)) } })} />
                <TextField label="Address" inputMode="url" value={l.url} onSave={(url) => { if (url && !safeUrl(url)) { toast('That address isn’t a web link, so it wasn’t kept.'); return; } void edit({ kind: 'profile', id: 'me', set: { links: p.links.map((x, j) => (j === i ? { ...x, url: safeUrl(url) } : x)) } }); }} />
                <button type="button" className="small-btn" onClick={() => void edit({ kind: 'profile', id: 'me', set: { links: p.links.filter((_, j) => j !== i) } })} aria-label={`Remove link ${l.label || l.url}`}>Remove</button>
              </div>
            ))}
            {p.links.length < 8 ? <button type="button" className="small-btn -ml-1.5 mt-1" onClick={() => void edit({ kind: 'profile', id: 'me', set: { links: [...p.links, { label: '', url: '' }] } })}>Add a link</button> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

const EntryBlock = memo(function EntryBlock({ entry: e, lines, ws, version, notes, changed, inTray, selected, first, last, siblings }: {
  entry: Entry; lines: Line[]; ws: Workspace; version: Version | undefined; notes: Map<string, Hint[]>; changed: Cutting['changed']; inTray: Set<string>; selected: string | null; first: boolean; last: boolean; siblings: Entry[];
}) {
  const [open, setOpen] = useState(false);
  const bare = e.kind === 'summary' || (e.kind === 'skills' && !e.title) || (e.kind === 'other' && !e.title);
  const isNew = !e.title && !e.org;
  const editing = open || (!bare && isNew);
  const save = (field: 'title' | 'org' | 'place' | 'start' | 'end') => (next: string, base: string) => {
    const value = field === 'start' || field === 'end' ? parseDate(next) : next;
    void editItem('entry', e, { [field]: value }, { [field]: field === 'start' || field === 'end' ? parseDate(base) : base }, version?.id);
  };
  const move = (by: number) => {
    const i = siblings.indexOf(e);
    const other = siblings[i + by];
    if (other) void edit([{ kind: 'entry', id: e.id, set: { order: i + by } }, { kind: 'entry', id: other.id, set: { order: i } }, ...siblings.filter((s) => s !== e && s !== other).map((s) => ({ kind: 'entry' as const, id: s.id, set: { order: siblings.indexOf(s) } }))]);
  };
  const dates = [formatDate(e.start, 'short'), formatDate(e.end, 'short')].filter(Boolean).join(' – ');
  const out = version ? isOut(ws, version, e) : false;
  return (
    <div className="mb-3" data-item={e.id}>
      {bare ? null : (
        <div className="flex items-start gap-2.5 py-1">
          {version ? <input type="checkbox" className="tick mt-1" checked={!out} onChange={(x) => void edit(setCut(version.id, e.id, { out: !x.target.checked }))} aria-label={`Use ${e.title || e.org || 'this entry'} in ${version.name}`} /> : null}
          <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={editing} onClick={() => setOpen(!open)}>
            <span className="block text-[15px] font-semibold leading-5">{e.title || e.org || 'New entry'}</span>
            <span className="block text-[13px] leading-5 text-thread-soft tabular">{[e.title ? e.org : '', dates].filter(Boolean).join(', ') || 'Add an employer and dates'}</span>
          </button>
          {selected === e.id ? <span className="sr-only">Selected on the page</span> : null}
        </div>
      )}
      {editing && !bare ? (
        <div className="mb-2 ml-[26px] grid grid-cols-2 gap-x-4 gap-y-1.5 border-l-2 border-chalk pl-3">
          <TextField label={e.kind === 'education' ? 'Degree or course' : e.kind === 'license' ? 'License' : 'Title'} value={e.title} onSave={save('title')} className="col-span-2" />
          <TextField label={e.kind === 'education' ? 'School' : e.kind === 'license' ? 'Given by' : 'Employer'} value={e.org} onSave={save('org')} className="col-span-2" />
          <TextField label="Place" value={e.place} onSave={save('place')} className="col-span-2" />
          <TextField label="From" value={formatDate(e.start, 'long')} onSave={save('start')} placeholder="March 2019" />
          <TextField label="To" value={formatDate(e.end, 'long')} onSave={save('end')} placeholder="present" />
          <div className="col-span-2 -ml-1.5 flex flex-wrap">
            <button type="button" className="small-btn" disabled={first} onClick={() => move(-1)}>Move up</button>
            <button type="button" className="small-btn" disabled={last} onClick={() => move(1)}>Move down</button>
            <button type="button" className="small-btn" onClick={() => { remove('entry', e, e.title || e.org || 'Entry'); }}>Delete</button>
            {isNew ? null : <button type="button" className="small-btn ml-auto" onClick={() => setOpen(false)}>Done</button>}
          </div>
        </div>
      ) : null}
      <Alts kind="entry" record={e} />
      {(notes.get(e.id) ?? []).map((h) => <HintNote key={h.rule} hint={h} />)}
      {version && changed.has(e.id) ? <Changed item={e} version={version} change={changed.get(e.id)!} /> : null}
      {lines.map((l, i) => (
        <LineRow key={l.id} line={l} kind={e.kind} version={version} out={version ? !!getCut(ws, version.id, l.id)?.out : false} tray={inTray.has(l.id)} notes={notes.get(l.id)} change={changed.get(l.id)} selected={selected === l.id} prev={lines[i - 1]} next={lines[i + 1]} />
      ))}
      <button type="button" className={cn('small-btn', bare ? '-ml-1.5' : 'ml-[20px]')} onClick={() => {
        const id = newId();
        void edit({ kind: 'line', id, set: { entryId: e.id, order: (lines.at(-1)?.order ?? 0) + 1, text: '' } }).then(() => focusItem(id));
      }}>Add a line</button>
    </div>
  );
});

function remove(kind: 'line' | 'entry', item: Line | Entry, label: string) {
  void edit({ kind, id: item.id, set: { deleted: true } });
  toast(`Deleted “${label.length > 40 ? `${label.slice(0, 40)}…` : label}”`, { duration: 10000, action: { label: 'Undo', onClick: () => void edit({ kind, id: item.id, set: { deleted: false } }) } });
}

const LineRow = memo(function LineRow({ line: l, kind, version, out, tray, notes, change, selected, prev, next }: {
  line: Line; kind: SectionKind; version: Version | undefined; out: boolean; tray: boolean; notes?: Hint[]; change?: { was: string; now: string; at: number }; selected: boolean; prev?: Line; next?: Line;
}) {
  const [noting, setNoting] = useState(false);
  const swap = (other: Line) => void edit([{ kind: 'line', id: l.id, set: { order: other.order } }, { kind: 'line', id: other.id, set: { order: l.order } }]);
  const short = l.text.slice(0, 40) || 'empty line';
  return (
    <div className={cn('group/line relative py-0.5', selected && 'bg-chalk-pale')} data-item={l.id}>
      <div className="flex items-start gap-2.5">
        {version ? <input type="checkbox" className="tick mt-[7px]" checked={!out} onChange={(e) => void edit(setCut(version.id, l.id, { out: !e.target.checked }))} aria-label={`Use in ${version.name}: ${short}`} /> : null}
        <AreaField
          label={`Line: ${short}`} hideLabel oneLine value={l.text} maxLength={config.limits.lineChars} placeholder={placeholders[kind]} className="min-w-0 flex-1"
          inputClass={cn('border-transparent py-1 text-[15px] leading-[1.4] hover:border-input', (tray || out) && 'text-thread-soft')}
          onSave={(text, base, before) => void editItem('line', l, { text }, { text: base }, version?.id, before)}
        />
      </div>
      <div className="ml-[26px]">
        {tray ? <p className="text-[13px] leading-5 text-thread-soft">In the tray</p> : out ? <p className="text-[13px] leading-5 text-thread-soft">Left out of this version</p> : null}
        <Alts kind="line" record={l} />
        {change && version ? <Changed item={l} version={version} change={change} /> : null}
        {(notes ?? []).map((h) => <HintNote key={h.rule} hint={h} />)}
        {noting || l.note ? <AreaField label="Private note" value={l.note} onSave={(note, base) => void edit({ kind: 'line', id: l.id, set: { note }, base: { note: base } })} placeholder="Only you see this" inputClass="text-[13px]" /> : null}
        <div className="-ml-1.5 hidden flex-wrap group-focus-within/line:flex">
          <button type="button" className="small-btn" disabled={!prev} onClick={() => prev && swap(prev)}>Up</button>
          <button type="button" className="small-btn" disabled={!next} onClick={() => next && swap(next)}>Down</button>
          {l.note || noting ? null : <button type="button" className="small-btn" onClick={() => setNoting(true)}>Add a private note</button>}
          <button type="button" className="small-btn" onClick={() => remove('line', l, l.text || 'Empty line')}>Delete</button>
        </div>
      </div>
    </div>
  );
});

function HintNote({ hint }: { hint: Hint }) {
  return <p className="flex gap-2 text-[13px] leading-[1.4] text-thread-soft"><span aria-hidden className="mt-[8px] h-0 w-3 shrink-0 border-t border-dashed border-thread-soft" /><span>{hint.text}</span></p>;
}

/** Another version, or another tab, changed this. Says what it was before. */
function Changed({ item, version, change }: { item: Line | Entry; version: Version; change: { was: string; now: string; at: number } }) {
  return (
    <div className="my-1 border-l-2 border-dashed border-thread pl-2.5 text-[13px] leading-[1.4]">
      <p className="text-thread-soft">Changed {longDate(change.at)}. It was: <span className="text-thread">{change.was}</span></p>
      <button type="button" className="small-btn -ml-1.5" onClick={() => void edit(setCut(version.id, item.id, { seenAt: Date.now() }))}>Got it</button>
    </div>
  );
}

/** 2 tabs changed the same words, so both are here until the person picks. */
export function Alts({ kind, record, only }: { kind: Kind; record: AnyRecord; only?: string }) {
  if (!record.alts.some((a) => !only || a.field === only)) return null;
  const now = record as unknown as Record<string, unknown>;
  return (
    <div className="my-1 border-l-2 border-chalk pl-2.5 text-[13px] leading-[1.4]" role="status">
      {record.alts.map((a, i) => only && a.field !== only ? null : (
        <div key={`${a.field}${i}`} className="mb-1.5">
          <p className="text-thread-soft">This changed in 2 places at once. The other text is:</p>
          <p className="whitespace-pre-line">{a.value}</p>
          <div className="-ml-1.5 flex flex-wrap">
            <button type="button" className="small-btn" onClick={() => void edit({ kind, id: record.id, set: { [a.field]: a.value, alts: record.alts.filter((_, j) => j !== i) } })}>Use this text</button>
            {kind === 'line' && a.field === 'text' ? <button type="button" className="small-btn" onClick={() => void edit([{ kind: 'line', id: newId(), set: { entryId: now.entryId, order: (now.order as number) + 0.5, text: a.value } }, { kind, id: record.id, set: { alts: record.alts.filter((_, j) => j !== i) } }])}>Keep both as lines</button> : null}
            <button type="button" className="small-btn" onClick={() => void edit({ kind, id: record.id, set: { alts: record.alts.filter((_, j) => j !== i) } })}>Keep the text above</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function HelpSwitches({ off }: { off: string[] }) {
  return (
    <section className="px-4 py-3">
      <h3 className="mb-1 text-[13px] font-semibold text-thread-soft">Quiet help while you write</h3>
      {(Object.keys(helpRules) as HelpRule[]).map((r) => (
        <Check key={r} label={helpRules[r].label} hint={helpRules[r].about} checked={!off.includes(r)} onChange={(on) => void edit({ kind: 'profile', id: 'me', set: { helpOff: on ? off.filter((x) => x !== r) : [...off, r] } })} />
      ))}
    </section>
  );
}
