import { useMemo, useRef } from 'react';
import { edit } from '~/client/store';
import { Check, Note, PanelTitle } from '~/components/kit';
import { layoutLetter, layoutResume } from '~/engine/layout';
import { papers, type LetterDoc, type Paper } from '~/engine/types';
import { config } from '~/inseam.config';
import { cn } from '~/lib/utils';
import type { Version } from '~/model/records';
import { getEntries, getProfile, versionSections } from '~/model/workspace';
import { resumeStyles } from '~/resume-styles';
import { Sheet } from './Sheet';
import type { Cutting } from './use-maker';

export const setStyle = (versionId: string, style: string) => void edit({ kind: 'style', id: versionId, set: { style } });

/** The 6 styles, each shown with the person's own words. */
export function StylePicker({ version, cutting, letter }: { version: Version; cutting: Cutting; letter?: LetterDoc }) {
  const { cut, style: current, paper } = cutting;
  const minis = useMemo(() => (cut ? resumeStyles.map((s) => ({ s, layout: letter ? layoutLetter(letter, s, paper) : layoutResume(cut.doc, s, paper) })) : []), [cut?.doc, letter, paper]);
  const group = useRef<HTMLDivElement>(null);
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const i = (resumeStyles.indexOf(current) + by + resumeStyles.length) % resumeStyles.length;
    setStyle(version.id, resumeStyles[i]!.id);
    group.current?.querySelectorAll<HTMLElement>('[role=radio]')[i]?.focus();
  };
  return (
    <div ref={group} role="radiogroup" aria-label="Style" className="grid grid-cols-2 gap-x-3 gap-y-4" onKeyDown={keys}>
      {minis.map(({ s, layout }) => {
        const on = s.id === current.id;
        return (
          <button key={s.id} type="button" role="radio" aria-label={`${s.name}. ${s.note}`} aria-checked={on} tabIndex={on ? 0 : -1} onClick={() => setStyle(version.id, s.id)} className="group/style flex flex-col justify-start text-left">
            <span aria-hidden className={cn('block h-40 overflow-hidden border', on ? 'border-chalk outline-2 outline-chalk' : 'border-input group-hover/style:border-thread')}><Sheet layout={layout} index={0} /></span>
            <span className="mt-1.5 block text-[14px] font-semibold leading-5">{s.name}</span>
            <span className="block text-[13px] leading-[1.35] text-thread-soft">{s.note}</span>
          </button>
        );
      })}
    </div>
  );
}

const contactLabels = { city: 'City and state', phone: 'Phone', email: 'Email', links: 'Links', street: 'Street address' } as const;

export function StylePanel({ version, cutting }: { version: Version; cutting: Cutting }) {
  const { ws, paper } = cutting;
  const p = getProfile(ws);
  const used = versionSections(version).filter((s) => getEntries(ws).some((e) => e.kind === s));
  const shift = (i: number, by: number) => {
    const next = [...used];
    [next[i], next[i + by]] = [next[i + by]!, next[i]!];
    void edit({ kind: 'version', id: version.id, set: { sections: next } });
  };
  return (
    <div className="slip on-paper p-4">
      <PanelTitle className="mb-2">Try it on</PanelTitle>
      <StylePicker version={version} cutting={cutting} />
      <fieldset className="mt-5 border-t border-rule pt-3">
        <legend className="float-left mb-1 w-full text-[14px] font-semibold">Paper</legend>
        <div className="clear-both flex gap-5">
          {(Object.keys(papers) as Paper[]).map((x) => (
            <label key={x} className="flex cursor-pointer items-center gap-2 text-[15px]"><input type="radio" name="paper" className="tick" checked={paper === x} onChange={() => void edit({ kind: 'style', id: version.id, set: { paper: x } })} />{papers[x].label}</label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4 border-t border-rule pt-3">
        <legend className="float-left mb-1 w-full text-[14px] font-semibold">On this resume</legend>
        <div className="clear-both">
          {(Object.keys(contactLabels) as (keyof typeof contactLabels)[]).map((c) => (
            <Check key={c} label={contactLabels[c]} checked={version.contacts.includes(c)}
              hint={(c === 'links' ? !p.links.some((l) => l.url) : !p[c]) ? 'Not filled in yet' : undefined}
              onChange={(on) => void edit({ kind: 'version', id: version.id, set: { contacts: on ? [...version.contacts, c] : version.contacts.filter((x) => x !== c) } })} />
          ))}
        </div>
        <Note className="mt-1">No photo: many U.S. employers set a resume with a photo aside, to keep hiring fair.</Note>
      </fieldset>
      {used.length > 1 ? (
        <div className="mt-4 border-t border-rule pt-3">
          <h3 className="mb-1 text-[14px] font-semibold">Order of sections</h3>
          <ol>
            {used.map((s, i) => (
              <li key={s} className="flex items-center justify-between py-0.5 text-[15px]">
                {config.sections[s]}
                <span>
                  <button type="button" className="small-btn" disabled={i === 0} onClick={() => shift(i, -1)} aria-label={`Move ${config.sections[s]} up`}>Up</button>
                  <button type="button" className="small-btn" disabled={i === used.length - 1} onClick={() => shift(i, 1)} aria-label={`Move ${config.sections[s]} down`}>Down</button>
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
