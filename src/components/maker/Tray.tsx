import { useRef, useState } from 'react';
import { edit } from '~/client/store';
import { cn } from '~/lib/utils';
import type { Line, Version } from '~/model/records';
import { allLines, isOut } from '~/model/workspace';
import { focusItem } from './Lines';
import { orderPatches, setCut, type Cutting } from './use-maker';

/**
 * 1 list, from the line that stays longest to the line that goes first. The
 * tape cuts it: what is above is on the page, and what is below is in the tray.
 */
export function TrayPanel({ version, cutting, onEdit }: { version: Version; cutting: Cutting; onEdit: (id: string) => void }) {
  const { cut, ws, tooLong } = cutting;
  const [all, setAll] = useState(false);
  const [drag, setDrag] = useState<{ id: string; over: number } | null>(null);
  const list = useRef<HTMLOListElement>(null);
  if (!cut) return null;
  const order = [...cut.kept, ...cut.fell];
  const keep = cut.kept.length;
  const from = all ? 0 : Math.max(0, keep - 3);
  const leftOut = allLines(ws).filter((l) => isOut(ws, version, l) && l.text.trim());

  const move = (id: string, to: number) => {
    const next = order.filter((l) => l.id !== id);
    next.splice(Math.max(0, Math.min(next.length, to)), 0, order.find((l) => l.id === id)!);
    void edit(orderPatches(version.id, next));
  };
  const startDrag = (e: React.PointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    let over = order.findIndex((l) => l.id === id);
    setDrag({ id, over });
    const onMove = (m: PointerEvent) => {
      const rows = [...(list.current?.querySelectorAll<HTMLElement>('[data-slip]') ?? [])];
      const hit = rows.findIndex((r) => m.clientY < r.getBoundingClientRect().top + r.offsetHeight / 2);
      over = from + (hit < 0 ? rows.length : hit);
      setDrag({ id, over });
    };
    const end = () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      setDrag(null);
      const was = order.findIndex((l) => l.id === id);
      if (over !== was && over !== was + 1) move(id, over > was ? over - 1 : over);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  };

  const row = (l: Line, i: number) => {
    const inTray = i >= keep;
    return (
      <li key={l.id} data-slip={l.id} className={cn('group/slip relative mb-1.5 flex', inTray ? 'slip slip-in' : 'border border-mat-line', drag?.id === l.id && 'opacity-60')}>
        {drag && drag.over === i ? <span aria-hidden className="absolute -top-1 left-0 right-0 h-0.5 bg-paper" /> : null}
        <button type="button" tabIndex={-1} aria-hidden onPointerDown={(e) => startDrag(e, l.id)} className={cn('w-7 shrink-0 cursor-grab touch-none text-center text-[13px] tabular', inTray ? 'text-thread-soft' : 'text-mat-soft')}>{i + 1}</button>
        <div className={cn('min-w-0 flex-1 py-1.5 pr-2', inTray ? 'on-paper' : '')}>
          <button type="button" className="line-clamp-2 w-full text-left text-[14px] leading-[1.35]" onClick={() => onEdit(l.id)}>{l.text}</button>
          <div className="-ml-1.5 hidden group-focus-within/slip:flex group-hover/slip:flex">
            <button type="button" className={cn('small-btn', !inTray && '!text-mat-text')} disabled={i === 0} onClick={() => { move(l.id, i - 1); }}>Keep longer</button>
            <button type="button" className={cn('small-btn', !inTray && '!text-mat-text')} disabled={i === order.length - 1} onClick={() => { move(l.id, i + 1); }}>Let go sooner</button>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div>
      <p className="mb-2 text-[14px] leading-[1.45] text-mat-text">Lines leave from the bottom of this list. Drag a number, or use the buttons, to choose what goes first.</p>
      {keep > 3 ? <button type="button" className="link-mat mb-2 text-[14px]" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show only the next to go' : `Show all ${keep} lines on the page`}</button> : null}
      <ol ref={list} start={from + 1}>
        {order.slice(from, keep).map((l, i) => row(l, from + i))}
        <li aria-hidden={false} className="my-2.5 flex items-center gap-2 text-[13px] font-semibold text-mat-text" data-cut-mark>
          <span aria-hidden className="h-[5px] flex-1 bg-tape" />
          <span>{cut.fell.length ? `Tray: ${cut.fell.length} ${cut.fell.length === 1 ? 'line' : 'lines'}` : 'The tray is empty'}</span>
          <span aria-hidden className="h-[5px] flex-1 bg-tape" />
        </li>
        <li className="list-none"><div className="min-h-24 border border-mat-line bg-mat-deep p-2 pb-1" data-tray-target>
          {cut.fell.length ? <ol start={keep + 1}>{order.slice(keep).map((l, i) => row(l, keep + i))}</ol> : <p className="p-1 text-[14px] leading-[1.45] text-mat-soft">Everything fits. Push the tape up, and the least important lines slide in here. They come back when you pull it down.</p>}
        </div></li>
      </ol>
      {tooLong ? <p role="status" className="mt-2 text-[14px] text-mat-text">The headings alone are longer than this. Uncheck a job to go shorter.</p> : null}
      {leftOut.length ? (
        <div className="mt-4">
          <h3 className="mb-1.5 text-[14px] font-semibold">Left out by you</h3>
          <ul>{leftOut.map((l) => (
            <li key={l.id} className="mb-1.5 flex items-start gap-2 border border-dashed border-mat-soft px-2.5 py-1.5 text-[14px] leading-[1.35]">
              <span className="line-clamp-2 flex-1">{l.text}</span>
              <button type="button" className="link-mat shrink-0" onClick={() => void edit(setCut(version.id, l.id, { out: false }))}>Use it</button>
            </li>
          ))}</ul>
        </div>
      ) : null}
    </div>
  );
}
export { focusItem };
