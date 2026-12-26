import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { papers, type Layout } from '~/engine/types';
import { config } from '~/inseam.config';
import { DURATION, Glider, lines, reducedMotion, spots } from './glide';
import { facesOf, loadFaces, Sheet, type SheetExtras } from './Sheet';
import { Tape } from './Tape';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Finds the slip in the tray that belongs to a line, if it is on screen. */
const slip = (id: string) => {
  const el = document.querySelector(`[data-slip="${CSS.escape(id)}"]`) ?? document.querySelector('[data-tray-target]');
  const r = el?.getBoundingClientRect();
  if (!r || !r.width) return null;
  // Slips scrolled out of view are reached at the edge of the tray.
  const top = Math.min(window.innerHeight - 40, Math.max(60, r.top));
  return new DOMRect(r.left, top, r.width, r.height);
};

/** The page on the mat with the tape beside it. */
export function Stage({ layout, target, tape, glideKey, lineIds, label = 'Page', ...extras }: {
  layout: Layout; target: number;
  /** Left out for letters, which aren't cut to length. */
  tape?: { end: number; stops: number[]; summary: string; onPull: (pt: number) => void; onSet: (pt: number) => void };
  label?: string;
  /** Words glide only while this stays the same: another person starts fresh. */
  glideKey: string;
  lineIds: ReadonlySet<string>;
} & SheetExtras) {
  const stage = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glider = useRef<Glider | null>(null);
  const last = useRef<{ layout: Layout; key: string } | null>(null);
  const [arriving, setArriving] = useState(false);
  const paper = papers[layout.paper];
  const max = paper.h * config.limits.maxPages;

  const where = useCallback(() => {
    const r = pages.current!.getBoundingClientRect();
    return { left: r.left, top: r.top, scale: r.width / layout.w };
  }, [layout.w]);

  useIso(() => {
    const before = last.current;
    last.current = { layout, key: glideKey };
    if (!before || before.layout === layout) return;
    if (before.key !== glideKey || reducedMotion() || document.visibilityState === 'hidden') { glider.current?.stop(); return; }
    glider.current ??= new Glider(stage.current!, canvas.current!);
    // Paper sizes differ, so carry old places over to the new width.
    const from = spots(before.layout);
    if (before.layout.w !== layout.w) for (const s of from.values()) s.x *= layout.w / before.layout.w;
    glider.current.run(from, spots(layout), where, (id) => (lineIds.has(id) ? slip(id) : null), () => { setArriving(true); setTimeout(() => setArriving(false), DURATION); }, { before: lines(before.layout), after: lines(layout) });
  }, [layout, glideKey]);
  useEffect(() => () => glider.current?.stop(), []);
  useEffect(() => { void loadFaces(facesOf(layout)); }, [layout]);

  const count = Math.max(layout.pages.length, tape && target > paper.h + 1 ? 2 : 1);
  return (
    <div ref={stage} className="stage relative" data-arriving={arriving || undefined}>
      <div className={tape ? 'stage-grid' : undefined} style={tape ? { gridTemplateColumns: `minmax(0, 44fr) minmax(0, ${layout.w}fr)`, columnGap: '2.2%' } : undefined}>
        {/* The tape is 44 units wide where the page is its width in points, so both share 1 scale. */}
        {tape ? <div className="relative h-0"><Tape paper={layout.paper} target={target} {...tape} /></div> : null}
        <div ref={pages} className="stage-pages relative">
          {Array.from({ length: count }, (_, i) => (
            i < layout.pages.length || i === 0
              ? <div key={i} className={i ? 'page-seam relative' : 'relative'}><Sheet layout={layout} index={i} label={`${label}${layout.pages.length > 1 || label === 'Page' ? ` ${i + 1}` : ''}`} {...extras} /></div>
              : <div key={i} className="page-ghost" style={{ aspectRatio: `${layout.w} / ${layout.h}` }}><span>Page 2 starts here when the words reach it.</span></div>
          ))}
          {tape && Math.abs(target - paper.h) > 1 && target < max - 1 ? <div className="tape-line" aria-hidden style={{ top: `${(target / (count * paper.h)) * 100}%` }} /> : null}
        </div>
      </div>
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-40 hidden h-screen w-screen" aria-hidden />
    </div>
  );
}
