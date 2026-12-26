import { useMemo, useState } from 'react';
import { edit } from '~/client/store';
import { layoutLetter } from '~/engine/layout';
import { config } from '~/inseam.config';
import { cn } from '~/lib/utils';
import { buildLetter } from '~/model/workspace';
import { longDate } from '~/engine/dates';
import { AreaField, Note, PanelTitle, TextField } from './kit';
import { Alts } from './maker/Lines';
import { Stage } from './maker/Stage';
import { StylePicker } from './maker/StylePanel';
import { Versions } from './maker/Maker';
import type { Cutting, useVersion } from './maker/use-maker';

/** A cover letter in the same clothes as its resume. */
export function LetterEditor({ v, cutting }: { v: ReturnType<typeof useVersion>; cutting: Cutting }) {
  const version = v.version!;
  const { ws, style, paper } = cutting;
  const [view, setView] = useState<'write' | 'page'>('write');
  const doc = useMemo(() => buildLetter(ws, version), [ws.profile, version]);
  const layout = useMemo(() => layoutLetter(doc, style, paper), [doc, style, paper]);
  const save = (field: string) => (next: string, base: string) => void edit({ kind: 'version', id: version.id, set: { [field]: next }, base: { [field]: base } });
  const none = useMemo(() => new Set<string>(), []);
  return (
    <div className="mx-auto max-w-[1520px] px-4 pb-16 pt-5 sm:px-6">
      <h1 className="sr-only">Cover letter</h1>
      <Versions versions={v.versions} version={version} choose={v.choose} />
      <div role="tablist" aria-label="Letter" className="-mx-4 mb-4 flex border-b border-mat-line bg-mat-deep px-2 lg:hidden">
        {(['write', 'page'] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={view === t} onClick={() => setView(t)} className={cn('border-b-2 px-3 py-3 text-[14px]', view === t ? 'border-paper font-semibold' : 'border-transparent')}>{t === 'write' ? 'Write' : 'Page'}</button>)}
      </div>
      <div className="gap-7 lg:grid lg:grid-cols-[minmax(300px,440px)_minmax(0,1fr)] xl:grid-cols-[minmax(300px,440px)_minmax(0,1fr)_minmax(260px,300px)]">
        <div className={cn('slip on-paper self-start p-4', view !== 'write' && 'hidden lg:block')}>
          <PanelTitle>Letter for “{version.name}”</PanelTitle>
          <Note className="mb-3">Same name, same type, same paper as the resume.</Note>
          <TextField label="Date" value={version.letterDate} onSave={save('letterDate')} placeholder={longDate(Date.now())} />
          <AreaField label="To" value={version.letterTo} onSave={save('letterTo')} placeholder="Name, employer, and city, on separate rows" className="mt-3" />
          <AreaField label="Letter" value={version.letterBody} onSave={save('letterBody')} maxLength={config.limits.letterChars} placeholder="Dear …" className="mt-3" inputClass="min-h-72" />
          <TextField label="Closing" value={version.letterClosing} onSave={save('letterClosing')} placeholder="Sincerely," className="mt-3" />
          <Alts kind="version" record={version} />
          {layout.pages.length > 1 ? <Note className="mt-3">This runs to {layout.pages.length} pages. Most people who hire read 1.</Note> : null}
        </div>
        <div className={cn('mx-auto w-full max-w-[860px]', view !== 'page' && 'hidden lg:block')}>
          <Stage layout={layout} target={Math.max(layout.h, layout.end)} glideKey={version.id} lineIds={none} label={`Letter, ${style.name}`} />
        </div>
        <div className={cn('mt-6 lg:col-span-2 xl:col-span-1 xl:mt-0', view !== 'page' && 'hidden lg:block')}>
          <div className="slip on-paper p-4"><PanelTitle className="mb-2">Try it on</PanelTitle><StylePicker version={version} cutting={cutting} letter={doc} /></div>
        </div>
      </div>
    </div>
  );
}
