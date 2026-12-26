import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { edit } from '~/client/store';
import { AreaField, Note, PanelTitle, TextField } from '~/components/kit';
import { config } from '~/inseam.config';
import { moveUp, orderForAd, wordsOf } from '~/model/match';
import { cutId, newId, type Patch, type Version } from '~/model/records';
import { getEntries, keepOrder, linesFor } from '~/model/workspace';
import { Alts } from './Lines';
import { orderPatches, snapshot, type Cutting } from './use-maker';

/** Paste an ad, see the shared words in chalk, and cut the resume for it. */
export function JobPanel({ version, cutting }: { version: Version; cutting: Cutting }) {
  const { ws, ad, match } = cutting;
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const save = (field: 'title' | 'org' | 'text') => (next: string, base: string) => {
    const id = ad?.id ?? newId();
    void edit([
      { kind: 'jobAd', id, set: { [field]: next }, ...(ad ? { base: { [field]: base } } : {}) },
      ...(ad ? [] : [{ kind: 'version' as const, id: version.id, set: { jobAdId: id } }])
    ]);
  };
  const cutForJob = () => {
    if (!match) return;
    const order = orderForAd(keepOrder(ws, version), match);
    const patches: Patch[] = orderPatches(version.id, order);
    const byLine = new Map(patches.map((p) => [p.set.itemId as string, p]));
    for (const e of getEntries(ws)) {
      if (e.kind === 'summary') continue;
      moveUp(linesFor(ws, version, e.id), match).forEach((l, i) => { const p = byLine.get(l.id); if (p) p.set.pos = i; });
    }
    const before = snapshot('cut', ws.cut, order.map((l) => cutId(version.id, l.id)));
    void edit(patches);
    toast(`${match.byLine.size} lines that share words with the ad moved up`, { duration: 10000, action: { label: 'Undo', onClick: () => void edit(before) } });
  };
  const has = !!ad?.text.trim();
  const shown = more ? 200 : 18;

  return (
    <div className="slip on-paper p-4">
      <PanelTitle>Cut for this job</PanelTitle>
      <Note className="mb-2">Paste the ad. Words it shares with your lines are marked in chalk. This uses rules, not AI: it compares words and writes nothing.</Note>
      <div className="grid grid-cols-2 gap-x-4">
        <TextField label="Job" value={ad?.title ?? ''} onSave={save('title')} />
        <TextField label="Employer" value={ad?.org ?? ''} onSave={save('org')} />
      </div>
      {ad ? <Alts kind="jobAd" record={ad} /> : null}
      {has && !editing ? (
        <>
          {match ? (
            <>
              <button type="button" className="btn btn-main mt-3 w-full" onClick={cutForJob} disabled={!match.byLine.size}>Move lines that fit up</button>
              <p className="mt-3 text-[14px] leading-[1.45]" role="status">
                {match.byLine.size ? <><strong>{match.byLine.size} of your lines</strong> share {match.shared.size} {match.shared.size === 1 ? 'word' : 'words'} with this ad.</> : 'None of your lines share a word with this ad yet.'}
              </p>
              {match.missing.length ? (
                <div className="mt-3">
                  <h3 className="text-[14px] font-semibold">In the ad, and never in your words</h3>
                  <p className="mt-1 text-[14px] leading-6">{match.missing.slice(0, shown).map((w, i) => (
                    <span key={w.word}>{i ? ', ' : ''}<span className="whitespace-nowrap">{w.word}{w.count > 1 ? <span className="text-thread-soft"> ({w.count} times)</span> : null}</span></span>
                  ))}{match.missing.length > shown ? ', ' : '.'}{match.missing.length > shown ? <button type="button" className="link" onClick={() => setMore(true)}>and {match.missing.length - shown} more</button> : null}</p>
                  <Note className="mt-1">If 1 of these is true of you, write a line about it. If it isn’t, leave it.</Note>
                </div>
              ) : null}
            </>
          ) : null}
          <div className="mt-4 border-t border-rule pt-3">
            <div className="flex items-baseline justify-between"><h3 className="text-[14px] font-semibold">The ad</h3><button type="button" className="link text-[14px]" onClick={() => setEditing(true)}>Edit</button></div>
            <ChalkedAd text={ad!.text} shared={match?.shared} />
          </div>
        </>
      ) : (
        // Typing keeps the field open. A pasted ad goes straight to its shared words.
        <div onFocusCapture={() => setEditing(true)} onPasteCapture={() => setTimeout(() => setEditing(false), 700)}>
          <AreaField label="Job ad" value={ad?.text ?? ''} onSave={save('text')} maxLength={config.limits.jobAdChars} placeholder="Paste the whole ad here" className="mt-2" inputClass="min-h-56 max-h-[50vh] overflow-auto text-[14px]" />
          {has ? <button type="button" className="btn btn-main mt-3" onClick={() => setEditing(false)}>Show the shared words</button> : null}
        </div>
      )}
    </div>
  );
}

function ChalkedAd({ text, shared }: { text: string; shared?: Set<string> }) {
  const parts = useMemo(() => {
    const out: React.ReactNode[] = [];
    let at = 0;
    for (const w of wordsOf(text)) {
      if (!shared?.has(w.stem)) continue;
      if (w.start > at) out.push(text.slice(at, w.start));
      out.push(<mark key={w.start} className="border-b-[1.5px] border-chalk bg-chalk-pale px-px text-thread">{text.slice(w.start, w.end)}</mark>);
      at = w.end;
    }
    out.push(text.slice(at));
    return out;
  }, [text, shared]);
  return <p className="mt-1 max-h-[46vh] overflow-auto whitespace-pre-line text-[14px] leading-[1.5]" tabIndex={0} aria-label="Job ad text">{parts}</p>;
}
